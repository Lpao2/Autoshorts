;(function(){if(Object.hasOwn(K,"MPM03003TremPousoV1")||Object.hasOwn(window,"MPM03003TremPousoV1"))throw Error("Expanded namespace occupied: "+"MPM03003TremPousoV1");})();
/* Acervo 3D: MPM03003TremPousoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03003TremPousoV1 && root.MPM03003TremPousoV1 !== api) throw Error('namespace ocupado'); root.MPM03003TremPousoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","compartimento","porta","amortecedor","pistao","roda","atuador","oleo","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'atuador_fraco']);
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
        e.cicloPorta=.5-.5*Math.cos((t-1.28)*1.4);
    e.recolhe=vel*suave((e.cicloPorta-.12)/.74);
    e.compressao=vel*(1-e.recolhe)*(.35+.35*Math.sin(t*4.1));
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03003TremPousoV1';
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

    function parafusos(pai, r,n,x,y,z,dir='z') {
      for(let i=0;i<n;i++){
        const a=i*TAU/n, j=r*Math.cos(a), k=r*Math.sin(a);
        eixo(pai,C.metal,.052,.062,x+(dir==='x'?0:j),y+(dir==='y'?0:k),z+(dir==='y'||dir==='x'?dir==='x'?j:k:0),dir,.052,undefined,6);
      }
    }


    chassi(p.base,4.64,2.16);
    for(const x of [-2,2]) {
      caixa(p.base,C.petroleo,.28,2.40,.38,x,1.40,-.63);
      caixa(p.base,C.salvia,.64,.18,.72,x,.31,-.63);
      for(let i=0;i<5;i++) eixo(p.base,C.metal,.062,.047,x,.66+i*.37,-.425,'z');
    }
    caixa(p.compartimento,C.salvia,4.38,.18,.62,0,2.79,-.53);
    for(const x of [-1.90,1.90]) caixa(p.compartimento,C.salvia,.55,.18,1.08,x,2.79,.03);
    barra(p.compartimento,C.amarelo,.034,[-1.64,2.89,-.22],[1.64,2.89,-.22]);
    caixa(p.compartimento,C.petroleo,4.38,.66,.12,0,2.50,-.86);
    for(let i=0;i<9;i++) {
      caixa(p.compartimento,C.creme,.069,.52,.70,-1.88+i*.47,2.52,-.46);
      eixo(p.compartimento,C.metal,.047,.051,-1.88+i*.47,2.79,.65,'z');
    }
    moldura(p.compartimento,4.31,.60,0,2.49,.61);
    const perna=grupo(p.amortecedor,-.83,2.58,.14);
    eixo(perna,C.petroleo,.18,.41,0,0,0,'z');
    casca(perna,.24,1.04,0,-.58,0);
    eixo(perna,C.cobre,.162,.12,0,-.48,-.02);
    perna.add(p.pistao,p.oleo); p.pistao.add(p.roda);
    eixo(p.pistao,C.metal,.115,.77,0,-1.06,0);
    eixo(p.pistao,C.cobre,.181,.105,0,-.72,0);
    for(const z of [-.18,.18]) barra(p.pistao,C.metal,.092,[0,-1.21,0],[.11,-1.65,z]);
    const pneu=grupo(p.roda,.11,-1.65,0);
    aro(pneu,C.escuro,.34,.135,0,0,0);
    eixo(pneu,C.petroleo,.249,.255,0,0,0,'z');
    eixo(pneu,C.metal,.194,.291,0,0,0,'z');
    eixo(pneu,C.cobre,.088,.324,0,0,0,'z');
    parafusos(pneu,.143,6,0,0,.151);
    for(let i=0;i<16;i++) {
      const q=grupo(pneu);q.rotation.z=i*TAU/16;caixa(q,C.petroleo,.065,.062,.158,0,.451,0).rotation.y=.24;
    }
    const porta=grupo(p.porta,1.0,2.21,-.77);
    caixa(porta,C.salvia,1.90,.113,1.24,0,0,.62);
    for(let i=0;i<6;i++) caixa(porta,C.metal,.061,.075,1.16,-.78+i*.31,.075,.62);
    barra(porta,C.amarelo,.038,[-.94,.053,1.24],[.94,.053,1.24]);
    const a=new T.Vector3(-1.79,2.37,.18), b=new T.Vector3(), delta=new T.Vector3(), cima=new T.Vector3(0,1,0);
    eixo(p.atuador,C.metal,.115,.31,a.x,a.y,a.z,'z');
    const camisa=eixo(p.atuador,C.creme,.111,1,0,0,0);
    const tirante=eixo(p.atuador,C.cobre,.056,1,0,0,0);
    const liquido=fluxo(p.oleo,[[0,-.30,.065],[.075,-.51,.10],[.06,-.78,.075],[0,-1.0,.065]],C.agua,8,.034);
    caixa(p.indicador,C.petroleo,.71,.28,.38,1.57,.30,.72);
    const verde=luz(p.indicador,0x91b889,1.74,.48,.74,.101), transito=luz(p.indicador,C.quente,1.41,.48,.74,.099);
    function animar(e){
      perna.rotation.z=e.recolhe*1.39;
      porta.rotation.x=(e.ativo?.90:0)*suave((e.cicloPorta+.10)*4)*suave((1.10-e.cicloPorta)*4);
      p.pistao.position.y=e.compressao*.23; pneu.rotation.z=-e.giro*(1-e.recolhe);
      b.set(-.83+.66*Math.sin(perna.rotation.z),2.58-.66*Math.cos(perna.rotation.z),.18);
      delta.subVectors(b,a);
      camisa.position.copy(a).addScaledVector(delta,.30);tirante.position.copy(a).addScaledVector(delta,.74);
      camisa.scale.y=delta.length()*.62;tirante.scale.y=delta.length()*.54;
      delta.normalize();camisa.quaternion.setFromUnitVectors(cima,delta);tirante.quaternion.copy(camisa.quaternion);
      liquido(e.giro*.12,e.ativo);verde(e.ativo?1-e.recolhe:0);transito(e.recolhe);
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
;(function(){const a=window["MPM03003TremPousoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03003TremPousoV1"]=a;})();
;(function(){if(typeof K["MPM03003TremPousoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03003TremPousoV1",true);
