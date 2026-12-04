;(function(){if(Object.hasOwn(K,"MPM03019RedutorEngrenagensV1")||Object.hasOwn(window,"MPM03019RedutorEngrenagensV1"))throw Error("Expanded namespace occupied: "+"MPM03019RedutorEngrenagensV1");})();
/* Acervo 3D: MPM03019RedutorEngrenagensV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03019RedutorEngrenagensV1 && root.MPM03019RedutorEngrenagensV1 !== api) throw Error('namespace ocupado'); root.MPM03019RedutorEngrenagensV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","carcaca","pinhao","coroa","eixos","rolamentos","oleo","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'lubrificacao_baixa']);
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
    g.name=nome||'MPM03019RedutorEngrenagensV1';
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


    chassi(p.base,4.53,2.56);
    const P=[-.90,1.84,0], R=[.34,1.84,0];
    caixa(p.carcaca,C.salvia,3.32,2.11,.15,-.23,1.51,-.82);
    caixa(p.carcaca,C.petroleo,3.37,.29,1.77,-.23,.47,.004);
    for(const x of [-1.83,1.34]) {
      caixa(p.carcaca,C.salvia,.16,2.08,1.64,x,1.61,.01);
      for(let i=0;i<6;i++) caixa(p.carcaca,C.metal,.09,.073,1.34,x,1.0+i*.266,.05);
    }
    caixa(p.carcaca,C.creme,3.32,.15,.55,-.23,2.68,-.59);
    moldura(p.carcaca,3.22,2.14,-.24,1.55,.85);
    const a=engrenagem(p.pinhao,...P,.469,14,C.metal,'z',.25);
    const b=engrenagem(p.coroa,...R,.874,26,C.cobre,'z',.28);
    const marcas=[], rol=[];
    for(const [x,y] of [P,R]){
      const q=grupo(p.eixos,x,y,0);
      eixo(q,C.metal,.107,1.97,0,0,-.15,'z');
      eixo(q,C.petroleo,.155,.22,0,0,.893,'z');
      caixa(q,C.amarelo,.085,.053,.082,.085,.068,1.03);
      marcas.push(q);
      aro(p.rolamentos,C.petroleo,.235,.055,x,y,-.48);
      aro(p.rolamentos,C.metal,.128,.034,x,y,-.48);
      const qR=grupo(p.rolamentos,x,y,.55);
      aro(qR,C.metal,.224,.032,0,0,0);aro(qR,C.metal,.116,.024,0,0,0);
      const esferas=grupo(qR);
      for(let i=0;i<9;i++){
        const ang=i*TAU/9;bola(esferas,C.metal,.049,.174*Math.cos(ang),.174*Math.sin(ang),0);
      }
      rol.push(esferas);
    }
    const oleo=caixa(p.oleo,C.quente,3.02,.42,1.54,-.23,.77,.01,{...vidro,opacity:.39});
    const pts=Array.from({length:24},(_,i)=>{
      const inc=i*Math.PI*1.23/23;
      return [.34+Math.cos(inc-.55)*.82,1.79+Math.sin(inc-.55)*.81,.19+.05*Math.sin(inc)];
    });
    const banho=fluxo(p.oleo,pts,C.quente,18,.040);
    const gs=[-1.27,1.06].map(x=>medidor(p.indicador,x,.49,1.09,.192));
    function animar(e) {
      a.rotation.z=marcas[0].rotation.z=e.giro*1.24;
      b.rotation.z=marcas[1].rotation.z=-e.giro*1.24*14/26+Math.PI/26;
      rol[0].rotation.z=e.giro*.52;rol[1].rotation.z=-e.giro*.28;
      oleo.scale.y=e.falhou?.34:1;oleo.position.y=e.falhou?.64:.77;
      banho(e.giro*.16,e.ativo&&!e.falhou);
      gs[0](e.carga);gs[1](e.carga*14/26);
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
;(function(){const a=window["MPM03019RedutorEngrenagensV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03019RedutorEngrenagensV1"]=a;})();
;(function(){if(typeof K["MPM03019RedutorEngrenagensV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03019RedutorEngrenagensV1",true);
