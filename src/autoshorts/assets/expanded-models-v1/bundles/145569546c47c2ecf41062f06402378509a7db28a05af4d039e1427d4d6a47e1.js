;(function(){if(Object.hasOwn(K,"MPM03017FiltroAguaV1")||Object.hasOwn(window,"MPM03017FiltroAguaV1"))throw Error("Expanded namespace occupied: "+"MPM03017FiltroAguaV1");})();
/* Acervo 3D: MPM03017FiltroAguaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03017FiltroAguaV1 && root.MPM03017FiltroAguaV1 !== api) throw Error('namespace ocupado'); root.MPM03017FiltroAguaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","tanque","areia","carvao","sujeira","fluxo","valvulas","manometros"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'entupimento']);
  const modos = Object.freeze(["demo","filtragem","lavagem"]);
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
    const fase=ciclo(t/6.2);
    e.lavagem=ativo&&(o.modo==='lavagem'||o.modo==='demo'&&fase>.26&&fase<.59);
    const normal=.14+.74*suave(fase/.26);
    const lavada=.88-.69*suave((fase-.26)/.33);
    const depois=.19+.52*suave((fase-.59)/.41);
    const deposicao=fase<=.26?normal:fase<.59?lavada:depois;
    e.deposito=falhou?.94:o.modo==='lavagem'?.88-.69*suave(fase):o.modo==='filtragem'?normal:deposicao;
    e.montante=ativo?e.lavagem?.43:.50+e.deposito*.45:0;
    e.jusante=ativo?e.lavagem?.80:.43-e.deposito*.28:0;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03017FiltroAguaV1';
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


    chassi(p.base,4.49,2.44);
    const x=-.18,y=1.59,z=-.12;
    casca(p.tanque,1.01,2.22,x,y,z);
    for(const Y of [.49,2.70]){
      eixo(p.tanque,C.salvia,1.03,.10,x,Y,z);
      aro(p.tanque,C.amarelo,1.043,.034,x,Y,z,'y');
      parafusos(p.tanque,.91,12,x,Y+.068,z,'y');
    }
    caixa(p.tanque,C.petroleo,1.26,.26,1.36,x,.34,z);
    eixo(p.tanque,C.metal,.88,.117,x,.66,z);
    for(let i=0;i<12;i++) eixo(p.tanque,C.petroleo,.043,.075,x+Math.cos(i*TAU/12)*.63,.725,z+Math.sin(i*TAU/12)*.63);
    eixo(p.carvao,0x585a51,.91,.44,x,.93,z,'y',.91);
    eixo(p.areia,0xc3ab80,.92,.61,x,1.47,z,'y',.92);
    for(let i=0;i<36;i++){
      const r=.80*Math.sqrt((.5+i)/36), a=i*2.39996,k=i%4;
      const m=bola(k%2?p.areia:p.carvao,k%2?0xd1b48c:0x6a665a,.050+k*.013,x+r*Math.cos(a),k%2?1.78:.94,z+r*Math.sin(a));
      m.scale.y=.71;
    }
    const residuo=eixo(p.sujeira,0x927556,.89,.10,x,1.83,z);
    const sed=Array.from({length:29},(_,i)=>bola(p.sujeira,i%2?C.cobre:0x756652,.042+(i%5)*.008,0,0,0));
    const T1=[[-1.91,2.86,-.14],[-1.22,2.86,-.14],[-.71,2.55,.09],[-.50,2.15,.26],[-.38,1.76,.49],[-.38,1.09,.49],[-.33,.65,.43],[.57,.60,.43],[1.71,.68,.41]];
    const T2=[[1.73,.61,.41],[.69,.61,.43],[-.32,.63,.43],[-.30,1.35,.46],[-.26,1.88,.44],[.01,2.42,.38],[.46,2.83,.24],[1.71,2.86,.19]];
    tubo(p.valvulas,C.salvia,.097,T1.slice(0,4),vidro);
    tubo(p.valvulas,C.salvia,.099,T1.slice(-3),vidro);
    tubo(p.valvulas,C.salvia,.099,T2.slice(-3),vidro);
    const d=fluxo(p.fluxo,T1,C.azul,27,.043),w=fluxo(p.fluxo,T2,C.agua,30,.044);
    const mostradores=[-1.51,1.48].map((x,i)=>{
      barra(p.manometros,C.metal,.055,[i?1.34:-1.64,i?.69:2.83,.00],[x,i?1.28:2.40,.56]);
      return medidor(p.manometros,x,i?1.27:2.39,.63,.246);
    });
    const alav=grupo(p.valvulas,1.47,2.87,.17);
    eixo(alav,C.petroleo,.13,.17,0,0,0,'x');
    caixa(alav,C.vermelho,.32,.069,.083,.12,.12,0);
    function animar(e){
      residuo.scale.y=.14+.95*e.deposito;residuo.position.y=1.79+.05*residuo.scale.y;
      sed.forEach((m,i)=>{
        const r=.82*Math.sqrt((.5+i)/sed.length),a=i*2.39996,u=ciclo(e.t*.54+i*.137);
        m.visible=i/e.deposito<sed.length||e.lavagem;
        m.position.set(x+r*Math.cos(a)*(1-(e.lavagem?.62*u:0)),1.81+(e.lavagem?u*.85+.08:e.deposito*.10),z+r*Math.sin(a));
      });
      alav.rotation.y=e.lavagem?Math.PI/2:0;
      d(e.t*.32,e.ativo&&!e.lavagem);w(e.t*.35,e.lavagem);
      mostradores[0](e.montante);mostradores[1](e.jusante);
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
;(function(){const a=window["MPM03017FiltroAguaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03017FiltroAguaV1"]=a;})();
;(function(){if(typeof K["MPM03017FiltroAguaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03017FiltroAguaV1",true);
