;(function(){if(Object.hasOwn(K,"MPM03018DrenagemChuvaV1")||Object.hasOwn(window,"MPM03018DrenagemChuvaV1"))throw Error("Expanded namespace occupied: "+"MPM03018DrenagemChuvaV1");})();
/* Acervo 3D: MPM03018DrenagemChuvaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03018DrenagemChuvaV1 && root.MPM03018DrenagemChuvaV1 !== api) throw Error('namespace ocupado'); root.MPM03018DrenagemChuvaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","sarjeta","grelha","folhas","caixa_passagem","areia","cano","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'grelha_obstruida']);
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
    e.lamina=ativo?falhou?.62+.36*onda:.13+.32*onda:0;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03018DrenagemChuvaV1';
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


    chassi(p.base,5.39,2.58);
    for(const x of [-2.03,2.00]) caixa(p.base,C.petroleo,.41,1.69,.51,x,1.05,-.67);
    const H=2.22;
    chapa(p.sarjeta,0x8b9290,[[-2.48,.16],[-1.78,.14],[-1.13,.08],[-.53,-.025],[.28,-.04],[.67,.045],[2.42,.12],[2.42,-.20],[-2.48,-.20]],1.01,0,H,-.40,.031);
    caixa(p.sarjeta,C.creme,4.95,.18,.22,0,H+.20,-.98);
    for(let i=0;i<12;i++) caixa(p.sarjeta,C.metal,.389,.07,.42,-2.25+i*.41,H+.32,-.99);
    const grade=grupo(p.grelha,-.25,H,.47);
    for(const s of [-1,1]){
      caixa(grade,C.petroleo,1.36,.103,.119,0,.01,s*.38);
      caixa(grade,C.petroleo,.114,.10,.79,s*.62,.01,0);
    }
    for(let i=0;i<8;i++) caixa(grade,C.escuro,.056,.065,.69,-.53+i*.151,.031,0);
    const folhas=[];
    for(let i=0;i<9;i++){
      const q=grupo(p.folhas,-.74+i*.13,H+.101,.3+(i%3)*.18);
      chapa(q,i%3===1?C.cobre:0x8d9d66,[[-.112,0],[-.031,.068],[.088,.061],[.132,.01],[.052,-.057],[-.041,-.054]],.016,0,0,0,.008).rotation.x=-Math.PI/2;
      caixa(q,C.creme,.168,.019,.016,0,.020,0);
      folhas.push(q);
    }
    const x=-.36,z=.17;
    caixa(p.caixa_passagem,C.salvia,1.53,1.72,.14,x,1.28,-.45);
    caixa(p.caixa_passagem,C.petroleo,1.53,.17,1.41,x,.44,.10);
    for(const s of [-1,1]) caixa(p.caixa_passagem,C.salvia,.13,1.73,1.32,x+s*.72,1.32,.10);
    moldura(p.caixa_passagem,1.54,1.73,x,1.30,.79);
    for(let i=0;i<5;i++) caixa(p.caixa_passagem,C.metal,1.36,.038,.075,x,.66+i*.28,-.366);
    const areia=grupo(p.areia,x,.55,z);
    caixa(areia,0xb9a284,1.33,.12,1.06,0,.06,0);
    for(let i=0;i<19;i++){
      const a=bola(areia,i%2?0xb6a183:C.cobre,.043+(i%4)*.012,(i%7-3)*.16,.122,Math.floor(i/7)*.27-.29);a.scale.y=.62;
    }
    const cano=[[.32,1.20,.32],[.87,1.17,.35],[1.45,1.07,.45],[2.40,.94,.56]];
    tubo(p.cano,C.salvia,.209,cano,vidro);
    aro(p.cano,C.amarelo,.215,.041,.40,1.19,.33,'x');aro(p.cano,C.metal,.239,.049,2.38,.95,.55,'x');
    const a=fluxo(p.sarjeta,[[-2.35,H+.18,.14],[-1.57,H+.14,.16],[-.62,H+.09,.28],[-.27,H+.083,.49]],C.agua,19,.045);
    const b=fluxo(p.caixa_passagem,[[-.27,H+.02,.49],[-.38,1.79,.54],[-.39,1.31,.57],[-.37,1.02,.51],[.21,1.18,.36],...cano],C.azul,28,.041);
    const lago=caixa(p.sarjeta,C.agua,1.58,.037,.63,-.94,H+.079,.18,vidro);
    caixa(p.indicador,C.petroleo,.13,1.29,.10,-1.29,H-.73,.81);
    for(let i=0;i<8;i++) caixa(p.indicador,C.creme,.10,.019,.024,-1.29,H-1.29+i*.157,.872);
    const boia=caixa(p.indicador,C.amarelo,.16,.066,.058,-1.29,H-1.20,.92);
    function animar(e){
      folhas.forEach((q,i)=>{q.rotation.y=.65*Math.sin(i*2.2)+e.vel*.12*Math.sin(e.t*3.4+i);q.visible=i<5||e.falhou;});
      lago.scale.x=.34+e.lamina*.78;lago.position.y=H+.071+e.lamina*.08;
      areia.scale.y=.65+.41*e.onda*e.vel;
      a(e.t*.29,e.ativo);b(e.t*.23,e.ativo&&!e.falhou);
      boia.position.y=H-1.25+1.13*e.lamina;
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
;(function(){const a=window["MPM03018DrenagemChuvaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03018DrenagemChuvaV1"]=a;})();
;(function(){if(typeof K["MPM03018DrenagemChuvaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03018DrenagemChuvaV1",true);
