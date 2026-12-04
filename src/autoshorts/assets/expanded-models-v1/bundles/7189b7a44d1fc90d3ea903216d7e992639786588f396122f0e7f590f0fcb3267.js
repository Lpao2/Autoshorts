;(function(){if(Object.hasOwn(K,"MPM03016CaldeiraVaporV1")||Object.hasOwn(window,"MPM03016CaldeiraVaporV1"))throw Error("Expanded namespace occupied: "+"MPM03016CaldeiraVaporV1");})();
/* Acervo 3D: MPM03016CaldeiraVaporV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03016CaldeiraVaporV1 && root.MPM03016CaldeiraVaporV1 !== api) throw Error('namespace ocupado'); root.MPM03016CaldeiraVaporV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","fornalha","caldeira","vapor","turbina","condensador","retorno","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'condensacao_fraca']);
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
    g.name=nome||'MPM03016CaldeiraVaporV1';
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


    chassi(p.base,5.62,2.66);
    const x=-1.68,z=-.21;
    caixa(p.fornalha,C.petroleo,1.36,.20,1.28,x,.39,z);
    caixa(p.fornalha,C.salvia,1.36,1.85,.15,x,1.42,z-.52);
    for(const s of [-1,1]) caixa(p.fornalha,C.salvia,.14,1.86,1.23,x+s*.61,1.45,z);
    moldura(p.fornalha,1.32,1.75,x,1.42,z+.63);
    const chamas=[];
    for(let i=0;i<5;i++){
      const q=grupo(p.fornalha,x-.46+i*.23,.49,z+.11);
      eixo(q,C.metal,.104,.17,0,.047,0,'y');
      const m=eixo(q,i%2?C.quente:C.brasa,.02,.43,0,.29,0,'y',.112,{emissive:C.brasa,emissiveIntensity:.52},12);
      chamas.push(m);
      const iTub=x-.47+i*.235;
      tubo(p.caldeira,C.cobre,.047,[[iTub,.66,-.49],[iTub,.96,-.70],[iTub,1.57,-.48],[iTub,1.96,.04],[iTub,2.38,.12]],undefined,29);
      tubo(p.caldeira,C.metal,.049,[[iTub,.77,.04],[iTub,1.34,.11],[iTub,1.68,-.21],[iTub,2.22,-.31]],undefined,27);
    }
    casca(p.caldeira,.40,1.47,x,2.55,z,'x');
    for(const s of [-1,1]) eixo(p.caldeira,C.salvia,.413,.09,x+s*.76,2.55,z,'x');
    const nivel=caixa(p.caldeira,C.agua,1.37,.20,.51,x,2.38,z,{...vidro,opacity:.41});
    const valvula=eixo(p.caldeira,C.cobre,.088,.21,x,2.92,z);
    aro(p.caldeira,C.vermelho,.156,.040,x,3.02,z,'y');
    const hot=[[x+.59,2.65,z],[x+.98,2.89,z],[.11,2.88,z],[.27,2.38,z],[.34,1.92,z],[.73,1.77,z],[1.39,1.77,z],[2.01,1.77,z]];
    tubo(p.vapor,C.quente,.102,hot,vidro);
    const H=1.76;
    casca(p.turbina,.54,1.92,1.36,H,z,'x');
    eixo(p.turbina,C.metal,.083,2.02,1.37,H,z,'x');
    const rodas=[];
    for(let j=0;j<3;j++){
      const q=grupo(p.turbina,.74+j*.56,H,z),r=.31+j*.075;
      eixo(q,C.petroleo,r*.64,.15,0,0,0,'x');
      for(let i=0;i<11;i++){
        const a=grupo(q);a.rotation.x=i*TAU/11;
        caixa(a,j%2?C.cobre:C.quente,.095,r*.63,.117,0,r*.69,0).rotation.y=.47;
      }
      rodas.push(q);
    }
    caixa(p.condensador,C.salvia,2.10,.19,.97,1.30,.54,-.16);
    caixa(p.condensador,C.petroleo,2.11,.60,.13,1.30,.93,-.61);
    moldura(p.condensador,2.08,.60,1.30,.95,.32);
    const serp=[[2.24,1.58,z],[2.31,1.13,z],[2.12,1.05,.10],[.53,1.03,.10],[.50,.86,.09],[2.12,.82,.10],[2.14,.64,.10],[.71,.65,.10]];
    tubo(p.condensador,C.azul,.073,serp,vidro);
    const ret=[[.71,.65,.10],[.40,.49,.61],[-.31,.45,.65],[-1.51,.43,.62],[-2.17,.51,.54],[-2.34,1.31,.13],[-2.29,2.31,z]];
    tubo(p.retorno,C.salvia,.079,ret,vidro);
    eixo(p.retorno,C.metal,.152,.24,-.51,.46,.64,'x');
    const A=fluxo(p.vapor,hot,C.quente,24,.047),B=fluxo(p.condensador,serp,C.agua,19,.042),D=fluxo(p.retorno,ret,C.agua,20,.042);
    barra(p.indicador,C.metal,.049,[-.68,2.72,-.24],[-.63,2.71,.56]);
    const ag=medidor(p.indicador,-.63,2.72,.56,.233), ger=luz(p.indicador,C.amarelo,2.50,1.82,-.18,.113);
    caixa(p.indicador,C.petroleo,.23,.66,.26,2.49,1.42,-.18);
    function animar(e){
      chamas.forEach((m,i)=>{m.scale.y=e.ativo?.32+e.vel*(.51+.21*Math.sin(e.t*7+i*.89)):0.01;m.position.y=.13+.17*m.scale.y;});
      rodas.forEach((r,i)=>{r.rotation.x=e.giro*(1+i*.09);});
      nivel.scale.y=.72+e.carga*.58;valvula.position.y=2.92+e.carga*.07;
      A(e.t*.32,e.ativo);B(e.t*.37,e.ativo&&!e.falhou);D(e.t*.28,e.ativo&&!e.falhou);
      ag(e.carga);ger(e.vel);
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
;(function(){const a=window["MPM03016CaldeiraVaporV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03016CaldeiraVaporV1"]=a;})();
;(function(){if(typeof K["MPM03016CaldeiraVaporV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03016CaldeiraVaporV1",true);
