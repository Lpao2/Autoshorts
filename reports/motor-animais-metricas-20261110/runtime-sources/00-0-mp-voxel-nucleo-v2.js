(function (w) {
  'use strict';
  const K = w.K = w.K || {};
  if (K.MPVoxelNucleoV2) return;
  const cache = new Map();
  const T = () => { if (!w.THREE || w.THREE.REVISION !== '160') throw new Error('Three.js 0.160.0 necessario'); return w.THREE; };
  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth = x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const wave = x=> Math.sin(x*Math.PI*2);
  const finite=(v,n)=>{if(!Number.isFinite(v))throw Error(n+' deve ser finito');return v;};
  function acquire(type,key,make,owned) {
    const k=type+':'+key; let r=cache.get(k);
    if(!r){r={value:make(),refs:0};cache.set(k,r);}
    r.refs++;owned.push(k);return r.value;
  }
  function builder(){
    const THREE=T(), owned=[];
    function mat(color){return acquire('m',color,()=>new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,flatShading:true}),owned);}
    function cube(parent,name,x,y,z,w,h,d,color){
      const g=acquire('g','unit-box',()=>new THREE.BoxGeometry(1,1,1),owned);
      const m=new THREE.Mesh(g,mat(color)); m.name=name;m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    }
    // Polygon (XY cross-section), extruded along Z. Angles are actual planar facets.
    function prism(parent,name,x,y,z,pts,depth,color){
      const ky=JSON.stringify(pts)+'|'+depth;
      const geo=acquire('g','prism:'+ky,()=>{
        let shape = new THREE.Shape();shape.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)shape.lineTo(pts[i][0],pts[i][1]);shape.closePath();
        const g=new THREE.ExtrudeGeometry(shape,{depth:depth,bevelEnabled:false,curveSegments:1,steps:1});g.translate(0,0,-depth/2);g.computeVertexNormals();return g;
      },owned);
      const m=new THREE.Mesh(geo,mat(color));m.name=name;m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    }
    function eye(parent,name,x,y,z,r,color){const g=acquire('g','eye:'+r,()=>new THREE.SphereGeometry(r,8,6),owned);let m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.name=name;parent.add(m);return m;}
    function pivot(parent,name,x=0,y=0,z=0){let g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;}
    function release(){ for(const k of owned){const r=cache.get(k);if(!r)continue;if(--r.refs===0){r.value.dispose();cache.delete(k)}}owned.length=0; }
    return {THREE,cube,prism,eye,pivot,release};
  }
  function common(namespace,options,configure,actions,durations){
    const THREE=T();options=options||{};
    const allowed=['posicao','rotacaoY','escala','cores','coleira','manchas','oculos','galho'];
    for(const k of Object.keys(options))if(!allowed.includes(k))throw new Error('Opcao desconhecida: '+k);
    const pos=options.posicao||[0,0,0];if(!Array.isArray(pos)||pos.length!==3||pos.some(v=>!Number.isFinite(v)))throw Error('posicao invalida');
    const yaw=finite(options.rotacaoY??0,'rotacaoY');if(Math.abs(yaw)>Math.PI)throw Error('rotacaoY fora dos limites');
    const scale=finite(options.escala??1,'escala');if(scale<.65||scale>1.35)throw Error('escala fora dos limites');
    const b=builder(),g=new THREE.Group();g.name=namespace;g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(scale);
    const c=configure(b,g,options),ancoras=c.ancoras||{},juntas=c.juntas||{};
    let disposed=false,last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0};
    function live(){if(disposed)throw Error('Ator descartado');}
    function reset(){c.reset();}
    function atuar(name,t,opt={}){
      live();if(!actions.includes(name))throw Error('Acao desconhecida: '+name);
      finite(t,'tempo');if(!opt||typeof opt!=='object')throw Error('opcoes invalidas');
      for(const k of Object.keys(opt))if(!['duracao','intensidade','alvo','distanciaM','deslocamentoBaseM','transicaoFarejar','transicaoAlimentar'].includes(k))throw Error('Parametro desconhecido: '+k);
      const d=finite(opt.duracao??durations[name],'duracao');if(d<.35||d>20)throw Error('duracao fora dos limites');
      const p=clamp(t/d,0,1), amp=finite(opt.intensidade??1,'intensidade');if(amp<0||amp>1)throw Error('intensidade fora dos limites');
      const dist=finite(opt.distanciaM??0,'distanciaM');if(dist<0||dist>3)throw Error('distanciaM fora dos limites');
      const base=finite(opt.deslocamentoBaseM??0,'deslocamentoBaseM');if(base<0||base>6)throw Error('deslocamentoBaseM fora dos limites');
      let target=opt.alvo||null;
      if(target && Array.isArray(target) && (target.length!==3||target.some(v=>!Number.isFinite(v))))throw Error('alvo invalido');
      reset();const extra=c.animate(name,p,amp,{duracao:d,distanciaM:dist,deslocamentoBaseM:base,alvo:target,transicaoFarejar:opt.transicaoFarejar===true,transicaoAlimentar:opt.transicaoAlimentar===true})||{};
      g.updateMatrixWorld(true);
      last={nome:name,tempoLocalAbsoluto:t,duracao:d,progresso:p,deslocamentoM:extra.deslocamentoM||0,...extra};return JSON.parse(JSON.stringify(last));
    }
    function ancorasMundo(){live();g.updateMatrixWorld(true);const v=new THREE.Vector3(),r={};for(const [k,a] of Object.entries(ancoras)){a.getWorldPosition(v);r[k]=v.toArray();}return r;}
    const out={g,versao:'2.0.0',dimensoes:c.dimensoes,limites:{escala:[.65,1.35],rotacaoY:[-Math.PI,Math.PI],...c.limites},juntas,ancoras,capacidades:[...actions],duracoes:{...durations},atuar,
      olharPara(alvo,progresso=1){live();return c.look?c.look(alvo,clamp(progresso,0,1)):{limitado:true,yaw:0,inclinacao:0}},
      restaurarPose(){live();reset();last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0};g.updateMatrixWorld(true);return true;},
      ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(last));},
      descartar(){if(disposed)return;disposed=true;b.release();if(g.parent)g.parent.remove(g);}
    };reset();return out;
  }
  K.MPVoxelNucleoV2=Object.freeze({versao:'2.0.0',builder,common,clamp,smooth,wave,cacheStats:()=>({entries:cache.size,refs:Array.from(cache.values()).reduce((s,x)=>s+x.refs,0)})});
})(window);
