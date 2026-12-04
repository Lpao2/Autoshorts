;(function(){if(Object.hasOwn(K,"MPM03022BombeamentoRuralV1")||Object.hasOwn(window,"MPM03022BombeamentoRuralV1"))throw Error("Expanded namespace occupied: "+"MPM03022BombeamentoRuralV1");})();
/* Acervo 3D: MPM03022BombeamentoRuralV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03022BombeamentoRuralV1 && root.MPM03022BombeamentoRuralV1 !== api) throw Error('namespace ocupado'); root.MPM03022BombeamentoRuralV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","poco","bomba","tubulacao","caixa_elevada","boia","fluxo","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'boia_presa']);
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
    e.nivel=ativo?.24+.72*onda:.24;
    e.bomba=ativo&&(falhou||e.nivel<.86);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03022BombeamentoRuralV1';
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


    chassi(p.base,5.14,2.50);
    caixa(p.base,0x968873,4.88,.14,2.29,0,.28,0);
    const x=-1.32,z=-.11;
    casca(p.poco,.79,1.72,x,1.20,z, 'y',0x969a8a);
    eixo(p.poco,C.petroleo,.828,.13,x,.34,z);
    aro(p.poco,C.creme,.822,.082,x,2.11,z,'y');
    for(let i=0;i<6;i++){
      const Y=.59+i*.247,pts=Array.from({length:19},(_,k)=>[x+.795*Math.cos(Math.PI*k/18),Y,z-.795*Math.sin(Math.PI*k/18)]);
      tubo(p.poco,C.metal,.046,pts,undefined,20);
    }
    eixo(p.poco,C.agua,.746,1.12,x,.92,z,'y',.746,vidro);
    const B=grupo(p.bomba,x,1.0,.18);
    casca(B,.236,.94,0,0,0);
    const rotor=grupo(B);
    eixo(rotor,C.metal,.068,.95,0,0,0);
    for(let j=0;j<3;j++){
      eixo(rotor,C.cobre,.153,.092,0,-.24+j*.26,0);
      for(let i=0;i<6;i++) {
        const q=grupo(rotor,0,-.20+j*.26,0);q.rotation.y=i*TAU/6;
        caixa(q,C.amarelo,.080,.048,.108,.142,0,0).rotation.y=.43;
      }
    }
    eixo(B,C.petroleo,.235,.21,0,-.52,0);
    for(let i=0;i<9;i++){
      const a=i*TAU/9;caixa(B,C.metal,.028,.118,.041,.229*Math.cos(a),-.51,.229*Math.sin(a)).rotation.y=-a;
    }
    const tx=1.22,h=2.70;
    for(const u of [-1,1]) for(const s of [-1,1]){
      barra(p.caixa_elevada,C.petroleo,.080,[tx+u*.65,.35,s*.54],[tx+u*.48,2.22,s*.42]);
      barra(p.caixa_elevada,C.salvia,.043,[tx+u*.63,.58,s*.53],[tx-u*.48,2.15,s*.42]);
    }
    caixa(p.caixa_elevada,C.salvia,1.68,.157,1.44,tx,2.20,0);
    casca(p.caixa_elevada,.744,.95,tx,h,0);
    eixo(p.caixa_elevada,C.salvia,.74,.11,tx,2.25,0);
    aro(p.caixa_elevada,C.metal,.758,.052,tx,3.18,0,'y');
    const nivel=eixo(p.caixa_elevada,C.agua,.709,1,tx,2.58,0,'y',.709,vidro);
    const traj=[[x,.65,.18],[x,2.04,.19],[x,2.80,.28],[-.77,3.05,.28],[.53,3.05,.27],[.68,2.89,.26],[.76,2.76,.27]];
    tubo(p.tubulacao,C.salvia,.092,traj,vidro);
    aro(p.tubulacao,C.metal,.132,.043,x,2.12,.19,'y');
    const saida=[[tx,2.30,.25],[tx,1.82,.57],[1.54,1.40,.63],[1.97,1.23,.62],[2.30,1.22,.61]];
    tubo(p.tubulacao,C.salvia,.088,saida,vidro);
    const flut=grupo(p.boia,.66,2.88,.27);
    barra(flut,C.metal,.033,[0,0,0],[.55,0,0]);bola(flut,C.amarelo,.148,.57,0,0);
    const entra=fluxo(p.fluxo,traj,C.agua,30,.042), sai=fluxo(p.fluxo,saida,C.azul,14,.040);
    caixa(p.indicador,C.petroleo,.68,.54,.29,2.03,.70,.78);
    const l=luz(p.indicador,C.amarelo,1.81,1,.80,.10), n=medidor(p.indicador,2.13,.77,.96,.19);
    function animar(e){
      rotor.rotation.y=e.giro*.93*(e.bomba?1:0);
      nivel.scale.y=.28+.52*e.nivel;nivel.position.y=2.31+nivel.scale.y/2;
      const superficie=2.31+nivel.scale.y;
      flut.rotation.z=Math.asin(limite((superficie+.038-2.88)/.57,-1,1));
      entra(e.t*.31,e.bomba);sai(e.t*.27,e.ativo&&!e.bomba);l(e.bomba?1:0);n(e.nivel);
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
;(function(){const a=window["MPM03022BombeamentoRuralV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03022BombeamentoRuralV1"]=a;})();
;(function(){if(typeof K["MPM03022BombeamentoRuralV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03022BombeamentoRuralV1",true);
