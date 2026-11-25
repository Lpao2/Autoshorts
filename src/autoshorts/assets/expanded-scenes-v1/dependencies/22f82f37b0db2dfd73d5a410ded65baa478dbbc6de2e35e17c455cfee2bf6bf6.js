/* M01-A07 | 1.0.0-rc.1 | Three.js r160 global | candidato. */
(function(){'use strict';
 const K=window.K,T=window.THREE,VERSION='1.0.0-rc.1';
 if(!K||!T)throw Error('A07: carregue K e THREE primeiro');if(K.MPParedesV1)return;
 const presets=Object.freeze(Object.fromEntries(Object.entries({
  oficina:{parede:'#c8c3b2',rodape:'#697b79',batente:'#81918b',porta:'#8d9d98',detalhe:'#556a6b',vidro:'#c4e2df',metal:'#9fa9a6'},
  laboratorio:{parede:'#dce8e3',rodape:'#90aaa9',batente:'#b6c9c4',porta:'#a6c3c5',detalhe:'#78999e',vidro:'#c2e9ee',metal:'#a3b5b9'},
  rural:{parede:'#e4cbaa',rodape:'#a27d5e',batente:'#a47a51',porta:'#8d6948',detalhe:'#d2a879',vidro:'#c8e0d7',metal:'#717875'},
  casa:{parede:'#eee0cb',rodape:'#c4b19a',batente:'#f4ead9',porta:'#c7a47d',detalhe:'#e0c5a4',vidro:'#d3e8e7',metal:'#9c8973'},
  industrial:{parede:'#aeb9b6',rodape:'#626f74',batente:'#79888a',porta:'#789191',detalhe:'#d3aa62',vidro:'#b7d3d7',metal:'#8d9b9c'}
 }).map(([k,v])=>[k,Object.freeze(v)])));
 const EPS=1e-7,fail=m=>{throw Error('A07: '+m)},num=(v,n,a,b)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)fail(n+' inválido');return v;},bool=(v,n)=>{if(typeof v!=='boolean')fail(n+' deve ser booleano');return v;},pair=(v,n)=>{if(!Array.isArray(v)||v.length!==2)fail(n+' deve ser [x,z]');return v.map(x=>num(x,n,-10000,10000));},freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
 function options(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))fail('op inválida');const preset=op.preset??'oficina';if(!Object.hasOwn(presets,preset))fail('preset inválido');
  const inicio=pair(op.inicio??[0,0],'inicio'),fim=pair(op.fim??[6,0],'fim'),dx=fim[0]-inicio[0],dz=fim[1]-inicio[1],largura=num(Math.hypot(dx,dz),'comprimento',.3,100),altura=num(op.altura??3,'altura',.4,15),espessura=num(op.espessura??.22,'espessura',.06,1.5),y=num(op.y??0,'y',-10000,10000),angulo=-Math.atan2(dz,dx);
  const moldura=num(op.moldura??.065,'moldura',.025,.18),rodape=num(op.rodape??.12,'rodape',0,Math.min(.4,altura/3)),cores={...presets[preset]};
  if(op.cores!==undefined){if(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores))fail('cores inválidas');for(const [k,v] of Object.entries(op.cores)){if(!Object.hasOwn(cores,k)||typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))fail('cor inválida: '+k);cores[k]=v;}}
  const list=op.aberturas??[];if(!Array.isArray(list)||list.length>32)fail('aberturas: 0–32');const ids=new Set();
  const aberturas=list.map((a,i)=>{if(!a||typeof a!=='object'||Array.isArray(a))fail('abertura inválida');const tipo=a.tipo??'vao';if(!['porta','janela','vao'].includes(tipo))fail('tipo inválido');const id=a.id??'abertura_'+i;if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,48}$/.test(id)||ids.has(id))fail('id inválido ou repetido');ids.add(id);
   const x=num(a.x,'x',0,largura),w=num(a.largura??(tipo==='janela'?1.4:1),'largura abertura',.35,largura),b=num(a.y??(tipo==='janela'?1:0),'y abertura',0,altura),h=num(a.altura??(tipo==='janela'?1.15:2.15),'altura abertura',.35,altura);
   if(x<moldura||x+w>largura-moldura+EPS||b+h>altura-moldura+EPS)fail('abertura fora da parede ou sem margem estrutural: '+id);
   if(tipo==='porta'&&(b!==0||w<.65||h<1.2))fail('porta deve começar no piso e medir pelo menos .65 × 1.2');if(tipo==='janela'&&b<moldura)fail('janela requer peitoril');if(w<=moldura*2+.12||h<=moldura*2+.12)fail('abertura pequena para moldura');
   const dobradica=a.dobradica??'esquerda',sentido=a.sentido??1;if(!['esquerda','direita'].includes(dobradica)||![-1,1].includes(sentido))fail('dobradiça/sentido inválido');const abertura=num(a.abertura??0,'abertura inicial',0,1),vidro=bool(a.vidro??true,'vidro'),folhas=num(a.folhas??2,'folhas',1,4);if(!Number.isInteger(folhas))fail('folhas deve ser inteiro');if(tipo==='janela'&&w-2*moldura-(folhas-1)*moldura<folhas*.08)fail('janela estreita para número de folhas');
   return {id,tipo,x,y:b,largura:w,altura:h,dobradica,sentido,abertura,vidro,folhas};});
  for(let i=0;i<aberturas.length;i++)for(let j=i+1;j<aberturas.length;j++){const a=aberturas[i],b=aberturas[j],m=moldura*.7;if(a.x<b.x+b.largura+m&&a.x+a.largura+m>b.x&&a.y<b.y+b.altura+m&&a.y+a.altura+m>b.y)fail('aberturas sobrepostas ou próximas: '+a.id+' / '+b.id);}
  return {inicio,fim,largura,altura,espessura,y,angulo,preset,moldura,rodape,cores,aberturas,sombras:bool(op.sombras??true,'sombras'),detalhes:bool(op.detalhes??true,'detalhes')};
 }
 // Decomposição em faixas horizontais; nenhum sólido invade o vão.
 function planejar(op={}){const o=options(op),ys=[0,o.altura,...o.aberturas.flatMap(a=>[a.y,a.y+a.altura])].sort((a,b)=>a-b).filter((a,i,arr)=>!i||a-arr[i-1]>EPS),solidos=[];
  for(let i=1;i<ys.length;i++){const y=ys[i-1],h=ys[i]-y,mid=y+h/2,holes=o.aberturas.filter(a=>mid>a.y&&mid<a.y+a.altura).sort((a,b)=>a.x-b.x);let x=0;for(const a of holes){if(a.x-x>EPS)solidos.push({x,y,largura:a.x-x,altura:h});x=a.x+a.largura;}if(o.largura-x>EPS)solidos.push({x,y,largura:o.largura-x,altura:h});}
  const ancoras={inicio:[0,0,0],fim:[o.largura,0,0],centro:[o.largura/2,o.altura/2,0]};for(const a of o.aberturas){ancoras['vao:'+a.id]=[a.x+a.largura/2,a.y,0];ancoras['frente:'+a.id]=[a.x+a.largura/2,a.y,o.espessura/2+.5];ancoras['tras:'+a.id]=[a.x+a.largura/2,a.y,-o.espessura/2-.5];}return freeze({...o,solidos,ancoras,areaSolida:solidos.reduce((s,r)=>s+r.largura*r.altura,0)});
 }
 function mundo(p,v){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))fail('ponto local inválido');const [x,y,z]=v,c=Math.cos(p.angulo),s=Math.sin(p.angulo);return [p.inicio[0]+c*x+s*z,p.y+y,p.inicio[1]-s*x+c*z];}
 function criar(op={}){if(!op.scene?.isScene)fail('scene obrigatória');const p=planejar(op),root=new T.Group(),recursos=new Set(),portas=new Map(),aberturas=new Map();root.name='A07:'+p.preset;root.position.set(p.inicio[0],p.y,p.inicio[1]);root.rotation.y=p.angulo;let dead=false,meshCount=0;const live=()=>{if(dead)fail('parede descartada');};
  function liberar(){root.removeFromParent();for(const r of recursos)r.dispose();recursos.clear();}
  function material(key,extra={}){const m=new T.MeshStandardMaterial({color:p.cores[key],roughness:key==='metal'?.42:.85,metalness:key==='metal'?.35:0,...extra});recursos.add(m);return m;}
  let geo,mat;function box(parent,name,x,y,z,w,h,d,m,shadow=true){if(Math.min(w,h,d)<=EPS)fail('caixa degenerada '+name);const a=new T.Mesh(geo,m);a.name=name;a.position.set(x,y,z);a.scale.set(w,h,d);a.castShadow=p.sombras&&shadow;a.receiveShadow=p.sombras;parent.add(a);meshCount++;return a;}
  function rect(parent,name,x,y,w,h,d,m,z=0,shadow=true){return box(parent,name,x+w/2,y+h/2,z,w,h,d,m,shadow);}
  try{geo=new T.BoxGeometry(1,1,1);recursos.add(geo);mat=Object.fromEntries(Object.keys(p.cores).map(k=>[k,material(k,k==='vidro'?{transparent:true,opacity:.28,depthWrite:false,roughness:.27,metalness:0,side:T.DoubleSide}: {})]));
   for(const r of p.solidos)rect(root,'parede',r.x,r.y,r.largura,r.altura,p.espessura,mat.parede);
   if(p.rodape>0){for(const r of p.solidos){const h=Math.min(p.rodape,r.y+r.altura)-r.y;if(h>EPS)for(const s of [-1,1])rect(root,'rodape',r.x,r.y,r.largura,h,.035,mat.rodape,s*(p.espessura/2+.0175));}}
   for(const a of p.aberturas){const g=new T.Group();g.name='abertura:'+a.id;g.position.set(a.x,a.y,0);root.add(g);aberturas.set(a.id,g);const w=a.largura,h=a.altura,f=p.moldura,d=p.espessura+.032;
    if(a.tipo==='vao')continue;
    rect(g,'batente-esq',0,0,f,h,d,mat.batente);rect(g,'batente-dir',w-f,0,f,h,d,mat.batente);rect(g,'verga',f,h-f,w-2*f,f,d,mat.batente);
    if(a.tipo==='janela'){rect(g,'base-janela',f,0,w-2*f,f,d,mat.batente);if(p.detalhes)rect(g,'peitoril',-.025,-.025,w+.05,.05,d+.18,mat.detalhe);
     const iw=w-2*f,ih=h-2*f,pane=(iw-(a.folhas-1)*f)/a.folhas;
     for(let j=0;j<a.folhas;j++){const x=f+j*(pane+f);if(a.vidro)rect(g,'vidro',x,f,pane,ih,.018,mat.vidro,0,false);if(j<a.folhas-1)rect(g,'montante',x+pane,f,f,ih,d*.55,mat.batente);if(p.detalhes)rect(g,'travessa',x,f+ih*.55,pane,f*.55,d*.48,mat.batente);}
    }else{const leaf=new T.Group(),left=a.dobradica==='esquerda',sign=left?1:-1,gap=.014,lw=w-2*f-2*gap,lh=h-f-.035-gap,ld=Math.min(.075,p.espessura*.8),x=left?f+gap:w-f-gap;leaf.name='folha:'+a.id;const pivotZ=a.sentido*(ld/2+.018);leaf.position.set(x,.035,pivotZ);g.add(leaf);box(leaf,'folha',sign*lw/2,lh/2,0,lw,lh,ld,mat.porta);
     if(p.detalhes){for(const side of [-1,1]){for(const level of [.27,.73]){const pw=lw*.72,ph=lh*.37;box(leaf,'painel',sign*lw/2,lh*level,side*(ld/2+.006),pw,ph,.012,mat.detalhe);}box(leaf,'placa-macaneta',sign*(lw-.10),lh*.48,side*(ld/2+.016),.08,.15,.032,mat.metal);box(leaf,'macaneta',sign*(lw-.15),lh*.48,side*(ld/2+.044),.16,.045,.044,mat.metal);}}
     for(const yy of [.22,.78])box(leaf,'dobradica',0,lh*yy,a.sentido*(ld/2+.018),.042,.11,.04,mat.metal);for(const child of leaf.children)child.position.z-=pivotZ;const record={leaf,sign,sentido:a.sentido,valor:a.abertura};portas.set(a.id,record);leaf.rotation.y=-sign*a.sentido*a.abertura*Math.PI/2;
    }
   }op.scene.add(root);
  }catch(e){liberar();throw e;}
  function abrir(id,valor){live();const d=portas.get(id);if(!d)fail('porta inexistente: '+id);d.valor=num(valor,'abertura',0,1);d.leaf.rotation.y=-d.sign*d.sentido*d.valor*Math.PI/2;return d.valor;}
  return Object.freeze({root,version:VERSION,plano:p,stats:Object.freeze({solidos:p.solidos.length,malhas:meshCount,geometrias:1,materiais:recursos.size-1,portas:portas.size}),abrir,estadoPorta(id){live();if(!portas.has(id))fail('porta inexistente');return portas.get(id).valor;},objetoAbertura(id){live();return aberturas.get(id)??null;},ancora(id){live();if(!Object.hasOwn(p.ancoras,id))fail('âncora inexistente: '+id);return mundo(p,p.ancoras[id]);},visivel(v){live();root.visible=bool(v,'visivel');},descartar(){if(!dead){dead=true;liberar();}}});
 }
 K.MPParedesV1=Object.freeze({version:VERSION,presets,planejar,mundo,criar});
})();
