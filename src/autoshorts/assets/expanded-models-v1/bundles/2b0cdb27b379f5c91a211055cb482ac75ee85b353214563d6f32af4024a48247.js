;(function(){if(Object.hasOwn(K,"MPM03023ReleEletromecanicoV1")||Object.hasOwn(window,"MPM03023ReleEletromecanicoV1"))throw Error("Expanded namespace occupied: "+"MPM03023ReleEletromecanicoV1");})();
/* Acervo 3D: MPM03023ReleEletromecanicoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03023ReleEletromecanicoV1 && root.MPM03023ReleEletromecanicoV1 !== api) throw Error('namespace ocupado'); root.MPM03023ReleEletromecanicoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","bobina","nucleo","armadura","contatos","circuito_comando","circuito_carga","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'contato_preso']);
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
    const u=ciclo(t/3.2);
    e.bobina=ativo&&u>.16&&u<.68;
    e.fecho=falhou?1:ativo?suave((u-.16)/.046)*(1-suave((u-.68)/.047)):0;
    e.cargaLigada=e.fecho>.93;
    e.faisca=ativo&&!falhou&&((u>.189&&u<.215)||(u>.685&&u<.706));
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03023ReleEletromecanicoV1';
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

    function mola(pai,cor,r,espiras,alto,x,y,z,esp=.035) {
      const pontos=Array.from({length:espiras*12+1},(_,i)=>{
        const u=i/(espiras*12), a=u*TAU*espiras;
        return [x+r*Math.cos(a),y+u*alto,z+r*Math.sin(a)];
      });
      return tubo(pai,cor,esp,pontos,undefined,espiras*13);
    }


    chassi(p.base,4.78,2.43);
    caixa(p.base,C.salvia,3.68,.17,1.78,-.34,.32,0);
    caixa(p.base,C.creme,3.62,2.11,.073,-.36,1.47,-.91,vidro);
    caixa(p.base,C.creme,.08,2.10,1.77,-2.16,1.46,0,vidro);
    moldura(p.base,3.60,2.11,-.36,1.47,.91);
    const x=-.81,z=.0;
    eixo(p.nucleo,C.metal,.238,1.61,x,1.23,z);
    chapa(p.nucleo,C.metal,[[-.42,-.34],[.85,-.34],[.85,1.21],[.48,1.21],[.48,0],[-.42,0]],.24,x,.79,-.45,.037);
    for(const y of [.79,1.69]) eixo(p.bobina,C.petroleo,.48,.14,x,y,z);
    mola(p.bobina,C.cobre,.413,12,.84,x,.81,z,.046);
    for(const s of [-1,1]){
      eixo(p.circuito_comando,C.metal,.097,.17,-1.72,.50,s*.42);
      eixo(p.circuito_carga,C.cobre,.087,.17,1.20,.50,s*.54);
    }
    const a=grupo(p.armadura,.34,2.02,-.08);
    caixa(a,C.metal,1.75,.135,.39,-.35,0,0);
    eixo(p.armadura,C.cobre,.126,.52,.34,2.02,-.08,'z');
    mola(p.armadura,C.metal,.080,6,.40,-1.48,1.73,-.29,.019);
    a.add(p.contatos);
    caixa(p.contatos,C.cobre,.46,.075,.29,.47,-.12,.10);
    eixo(p.contatos,C.metal,.103,.093,.53,-.19,.10);
    barra(p.circuito_carga,C.cobre,.064,[1.14,.51,.022],[1.14,2.05,.022]);
    barra(p.circuito_carga,C.cobre,.059,[1.14,2.05,.022],[.89,2.05,.022]);
    eixo(p.circuito_carga,C.metal,.112,.128,.89,2.045,.022);
    const cent=grupo(p.contatos,.53,-.13,.11);
    const raios=Array.from({length:5},(_,i)=>{
      const ang=i*TAU/5;
      return barra(cent,C.amarelo,.018,[0,0,0],[.175*Math.cos(ang),.175*Math.sin(ang),.025],{emissive:C.quente,emissiveIntensity:.78});
    });
    const fraco=[[-1.73,.55,.44],[-1.62,.65,.61],[-1.36,.76,.58],[-1.20,.95,.26],[-.97,1.48,.41],[-.61,1.75,.36]];
    const forte=[[.90,2.045,.09],[1.14,2.045,.12],[1.14,1.17,.17],[1.19,.54,.55],[1.67,.55,.68],[2.09,.70,.64],[2.12,1.02,.62]];
    tubo(p.circuito_comando,C.petroleo,.054,fraco);
    tubo(p.circuito_carga,C.escuro,.061,forte);
    const F=fluxo(p.circuito_comando,fraco,C.amarelo,14,.039),D=fluxo(p.circuito_carga,forte,0xf0d395,16,.041);
    eixo(p.circuito_carga,C.petroleo,.167,.38,2.09,.62,.64);
    const l=luz(p.circuito_carga,C.quente,2.09,.93,.64,.178);
    const amp=medidor(p.indicador,-1.80,1.77,.64,.223),teste=luz(p.indicador,0x9abf92,-1.79,1.19,.67,.088);
    barra(p.indicador,C.metal,.060,[-1.82,.49,.61],[-1.82,1.82,.62]);
    function animar(e){
      a.rotation.z=-.145+.335*e.fecho;
      raios.forEach((m,i)=>{m.visible=e.faisca;m.scale.y=.72+.22*Math.sin(e.t*29+i);});
      cent.rotation.z=e.t*5.1;
      F(e.t*.36,e.bobina);D(e.t*.44,e.cargaLigada);l(e.cargaLigada?1:0);
      amp(e.bobina?.91:0);teste(e.fecho);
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
;(function(){const a=window["MPM03023ReleEletromecanicoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03023ReleEletromecanicoV1"]=a;})();
;(function(){if(typeof K["MPM03023ReleEletromecanicoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03023ReleEletromecanicoV1",true);
