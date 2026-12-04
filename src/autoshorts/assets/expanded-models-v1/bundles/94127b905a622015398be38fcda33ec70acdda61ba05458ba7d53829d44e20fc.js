;(function(){if(Object.hasOwn(K,"MPM03027ParedeJanelaV1")||Object.hasOwn(window,"MPM03027ParedeJanelaV1"))throw Error("Expanded namespace occupied: "+"MPM03027ParedeJanelaV1");})();
/* Acervo 3D: MPM03027ParedeJanelaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03027ParedeJanelaV1 && root.MPM03027ParedeJanelaV1 !== api) throw Error('namespace ocupado'); root.MPM03027ParedeJanelaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","parede_simples","parede_isolada","vidro_simples","vidro_duplo","calor_simples","calor_isolada","termometros"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'isolamento_umido']);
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
    e.simples=ativo?.21+.71*vel*onda:.16;
    e.isolada=ativo?.20+(falhou?.66:.30)*o.comando*onda:.16;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03027ParedeJanelaV1';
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


    chassi(p.base,5.20,2.78);
    const telha=0xb98871,areia=0xc8b79b,manta=0xc7a976;
    const variantes=[-1.27,1.27];
    for(const [i,x] of variantes.entries()){
      const pP=i?p.parede_isolada:p.parede_simples;
      const pV=i?p.vidro_duplo:p.vidro_simples;
      caixa(p.base,C.petroleo,2.33,.20,1.14,x,.33,-.10);
      caixa(pP,C.creme,2.17,.82,.62,x,.88,-.34);
      caixa(pP,C.creme,2.17,.34,.64,x,3.17,-.34);
      for(const s of [-1,1]) caixa(pP,C.creme,.45,1.87,.62,x+s*.86,2.18,-.34);
      caixa(pP,C.metal,2.31,.11,.74,x,3.37,-.34);
      moldura(pP,2.17,2.89,x,1.90,.20,.027);
      for(let j=0;j<4;j++) for(let k=0;k<5;k++){
        const bx=x+(k-2)*.413+(j%2?.042:-.042);
        caixa(pP,i?areia:telha,.371,.143,.33,bx,.52+j*.185,.061);
      }
      if(i){
        for(let j=0;j<5;j++) caixa(pP,manta,.302,.161,.27,x+.16,.53+j*.153,.263);
        for(const s of [-1,1]) caixa(pP,C.metal,.041,.82,.31,x+.15+s*.169,.87,.268);
        moldura(pP,.39,.77,x+.15,.87,.431,.018);
      }else{
        for(let j=0;j<4;j++) {
          caixa(pP,C.cobre,.528,.127,.292,x-.20,.54+j*.198,.267);
          caixa(pP,C.escuro,.398,.031,.04,x-.20,.555+j*.198,.424);
        }
      }
      for(const s of [-1,1]){
        caixa(pV,C.petroleo,1.48,.13,.64,x,2.19+s*.74,-.069);
        caixa(pV,C.petroleo,.123,1.52,.64,x+s*.697,2.19,-.069);
      }
      caixa(pV,C.salvia,1.64,.15,.75,x,1.38,-.08);
      for(const z of i?[-.14,.23]:[.13]){
        caixa(pV,0xabcbd4,1.251,1.342,.024,x,2.19,z,vidro);
        moldura(pV,1.26,1.35,x,2.19,z+.015,.019);
      }
      if(i) for(const s of [-1,1]) barra(pV,C.metal,.024,[x+s*.61,2.19,-.13],[x+s*.61,2.19,.22]);
    }
    const flechas=variantes.map((x,j)=>Array.from({length:6},(_,i)=>{
      const q=grupo(j?p.calor_isolada:p.calor_simples,x+(i%2?.31:-.30),i<4?1.97+(i%3)*.27:.72,0);
      const cor=i%2?C.quente:C.brasa;
      eixo(q,cor,.046,.207,0,0,0,'z',.046,{emissive:C.quente,emissiveIntensity:.36});
      eixo(q,cor,.005,.140,0,0,.158,'z',.097,{emissive:C.quente,emissiveIntensity:.36},14);
      return q;
    }));
    const term=variantes.map((pX,i)=>{
      const x=pX+.77, y=.52,z=.70;
      caixa(p.termometros,C.petroleo,.158,1.32,.14,x,y+.60,z);
      for(let j=0;j<9;j++) caixa(p.termometros,C.creme,.063,.019,.018,x+.051,y+.12+j*.134,z+.079);
      const cor=i?C.quente:C.vermelho;
      bola(p.termometros,cor,.095,x-.019,y+.05,z+.091);
      const col=eixo(p.termometros,cor,.040,1,x-.019,y+.49,z+.09);
      return v=>{col.scale.y=.13+v*.95;col.position.y=y+.06+col.scale.y/2;};
    });
    function animar(e){
      flechas.forEach((serie,j)=>serie.forEach((q,i)=>{
        const u=ciclo(e.t*(j?.22:.53)+i*.367);
        q.position.z=-.95+1.95*u;
        q.scale.setScalar((j?.67:1)*(.39+.56*e.vel));
        q.visible=e.ativo&&(i<4||j===0||e.falhou);
      }));
      term[0](e.simples);term[1](e.isolada);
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
;(function(){const a=window["MPM03027ParedeJanelaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03027ParedeJanelaV1"]=a;})();
;(function(){if(typeof K["MPM03027ParedeJanelaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03027ParedeJanelaV1",true);
