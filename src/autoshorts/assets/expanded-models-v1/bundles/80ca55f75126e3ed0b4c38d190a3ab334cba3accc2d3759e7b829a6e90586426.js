;(function(){if(Object.hasOwn(K,"MPM03020AspersorImpactoV1")||Object.hasOwn(window,"MPM03020AspersorImpactoV1"))throw Error("Expanded namespace occupied: "+"MPM03020AspersorImpactoV1");})();
/* Acervo 3D: MPM03020AspersorImpactoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03020AspersorImpactoV1 && root.MPM03020AspersorImpactoV1 !== api) throw Error('namespace ocupado'); root.MPM03020AspersorImpactoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","registro","corpo","bocal","braco","jato","solo","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'jato_fraco']);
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
    const batidas=t*vel*3.2;
    e.batida=ativo?suave(ciclo(batidas)*2)*(1-suave((ciclo(batidas)-.53)*3)):0;
    e.angulo=-.19+Math.floor(batidas)*.075;
    e.alcance=vel*(.80+.17*onda);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03020AspersorImpactoV1';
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

    function mola(pai,cor,r,espiras,alto,x,y,z,esp=.035) {
      const pontos=Array.from({length:espiras*12+1},(_,i)=>{
        const u=i/(espiras*12), a=u*TAU*espiras;
        return [x+r*Math.cos(a),y+u*alto,z+r*Math.sin(a)];
      });
      return tubo(pai,cor,esp,pontos,undefined,espiras*13);
    }


    chassi(p.base,4.78,2.82);
    caixa(p.base,0x8d816b,4.51,.14,2.55,0,.286,0);
    const x=-.58,z=-.14;
    const abastece=[[-2.23,.45,-.37],[-1.44,.44,-.36],[-.77,.44,-.21],[x,.62,z],[x,1.49,z]];
    tubo(p.base,C.salvia,.103,abastece,vidro);
    for(const q of [-2.18,-.99]) aro(p.base,C.metal,.13,.031,q,.45,-.36,'x');
    eixo(p.registro,C.petroleo,.179,.23,-1.51,.51,-.34,'x');
    eixo(p.registro,C.metal,.052,.39,-1.51,.73,-.34);
    const volante=grupo(p.registro,-1.51,.93,-.34);
    aro(volante,C.vermelho,.203,.034,0,0,0,'y');
    for(let i=0;i<4;i++){
      const a=i*TAU/4;barra(volante,C.vermelho,.028,[0,0,0],[.179*Math.cos(a),0,.179*Math.sin(a)]);
    }
    eixo(p.corpo,C.petroleo,.19,.23,x,.48,z);
    casca(p.corpo,.167,.97,x,1.03,z);
    eixo(p.corpo,C.cobre,.094,.94,x,1.02,z);
    aro(p.corpo,C.metal,.185,.049,x,1.50,z,'y');
    const cabeca=grupo(p.bocal,x,1.62,z);
    const pivo=grupo(cabeca);
    cabeca.add(p.braco);
    eixo(pivo,C.salvia,.146,.31,0,0,0);
    barra(pivo,C.metal,.084,[0,.02,0],[.45,.29,0]);
    const ponta=aro(pivo,C.amarelo,.092,.031,.45,.278,0,'x');ponta.rotation.z=.51;
    caixa(pivo,C.petroleo,.235,.14,.26,-.17,.04,0);
    const bat=grupo(p.braco,0,.155,0);
    mola(p.braco,C.cobre,.124,5,.235,0,.035,0,.025);
    barra(bat,C.cobre,.063,[-.21,0,0],[.374,.055,.053]);
    chapa(bat,C.cobre,[[.281,.04],[.46,.12],[.52,.12],[.465,-.08],[.35,-.09]],.08,0,0,.061);
    eixo(bat,C.amarelo,.115,.14,-.235,.01,0,'z');
    // retrabalho-v2: o aspersor era pequeno demais para a base; o equipamento cresce 1,6x a partir do pé do tubo.
    const KA=1.6;
    for(const q of [p.corpo,p.bocal]){q.scale.setScalar(KA);q.position.set(x*(1-KA),.36*(1-KA),z*(1-KA));}
    const molhado=malha(p.solo,new T.CircleGeometry(1.30,44),0x759da3,x,.362,z,{transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide});
    molhado.rotation.x=-Math.PI/2;
    for(let i=0;i<26;i++){
      const a=i*2.39996,r=.28+((i*37)%13)*.14;
      caixa(p.solo, i%2?0xa19479:0x766d5f,.076,.016,.09,Math.cos(a)*r,.365,Math.sin(a)*r*.59).rotation.y=a;
    }
    const letreiro=medidor(p.indicador,1.95,.69,.71,.23);
    caixa(p.indicador,C.petroleo,.21,.47,.21,1.95,.46,.61);
    const gotas=Array.from({length:39},(_,i)=>bola(p.jato,C.agua,.04+(i%4)*.007,0,0,0,{emissive:C.agua,emissiveIntensity:.36}));
    const F=fluxo(p.registro,abastece,C.azul,13,.031);
    function animar(e){
      volante.rotation.y=e.alcance*TAU*1.3;
      cabeca.rotation.y=e.angulo;bat.rotation.y=.17+.93*e.batida;
      molhado.scale.x=(.765+.52*e.alcance)/1.30;molhado.scale.y=molhado.scale.x;
      molhado.material.opacity=e.ativo?.14+.24*e.alcance:.08;
      gotas.forEach((m,i)=>{
        const u=ciclo(i/gotas.length+e.t*(.54+.54*e.vel)), a=e.angulo+(i%3-1)*u*.066;
        const r0=.445*KA, r=r0+(.765+.52*e.alcance-r0)*u, y0=.36+1.54*KA; // sai do bico, cai no círculo molhado
        m.position.set(x+r*Math.cos(a),.37+(y0-.37)*(1-u)+u*(1-u)*(3.6+1.0*e.alcance),z-r*Math.sin(a));
        m.visible=e.ativo&&e.vel>.05;
      });
      F(e.t*.34,e.ativo);letreiro(e.alcance);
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
;(function(){const a=window["MPM03020AspersorImpactoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03020AspersorImpactoV1"]=a;})();
;(function(){if(typeof K["MPM03020AspersorImpactoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03020AspersorImpactoV1",true);
