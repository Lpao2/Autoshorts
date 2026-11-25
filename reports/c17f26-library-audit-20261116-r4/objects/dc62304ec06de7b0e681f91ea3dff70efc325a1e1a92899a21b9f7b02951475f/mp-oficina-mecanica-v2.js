/* B11 - Oficina mecânica completa, candidato 2.0.0-rc.1. Three.js r160 global. */
(function () {
'use strict';
const K=window.K,T=window.THREE;
if(!K||!T)throw Error('B11: K e THREE obrigatórios');
if(Object.hasOwn(K,'MPOficinaV2'))return;
const version='2.0.0-rc.1';
const palettes={classica:{wood:0xc49a68,edge:0x8e6746,frame:0x547678,steel:0xaab7b7,dark:0x394b50,accent:0xd6a34e,red:0xab6551,cream:0xe7dcc0},industrial:{wood:0xa99d83,edge:0x797063,frame:0x61747f,steel:0xb8c3c7,dark:0x3b464b,accent:0xe4b55c,red:0xb96953,cream:0xdbded7},rural:{wood:0xc59b6c,edge:0x926847,frame:0x6c805f,steel:0xb5b9a9,dark:0x49534a,accent:0xe1b671,red:0xac604b,cream:0xf2e1bd}};
for(const p of Object.values(palettes))Object.freeze(p);Object.freeze(palettes);
function fail(m){throw Error('B11: '+m)}function num(v,n,a,b){if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)fail(n);return v}function bool(v,n){if(typeof v!=='boolean')fail(n);return v}function deps(){const a=K.MPAmbientesInternosV1,d=K.MPDecoracaoV1;if(!a?.planejar||!a?.criar||!d?.planejar||!d?.criar)fail('requer A07, A08 e A10');return {a,d};}function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}const rect=(x,z,w,h)=>({tipo:'retangulo',centro:[x,z],tamanho:[w,h]});
function planejar(op={}){
 const {a,d}=deps();const preset=op.preset??'classica';if(!Object.hasOwn(palettes,preset))fail('preset');
 const y=num(op.y??0,'y',-100,100), estoque=bool(op.estoque??true,'estoque'), bancada=bool(op.bancada??true,'bancada'), auxiliares=bool(op.auxiliares??true,'auxiliares'), densidade=num(op.densidade??.7,'densidade',0,1),seed=num(op.seed??17,'seed',0,4294967295),sombras=bool(op.sombras??true,'sombras');if(!Number.isInteger(seed))fail('seed');
 const principal={id:'oficina',retangulo:[-6,-5,6,5],preset:preset==='rural'?'rural':'oficina',padrao:'placas',aberturas:{norte:[{id:'janela-a',tipo:'janela',x:1.3,largura:2.8,y:1.15,altura:1.65,folhas:3},{id:'janela-b',tipo:'janela',x:7.8,largura:2.8,y:1.15,altura:1.65,folhas:3}],sul:[{id:'entrada',tipo:'porta',x:1.5,largura:1.5,altura:2.5}],...(estoque?{leste:[{id:'estoque',tipo:'porta',x:1.4,largura:1.35,altura:2.4}]}:{})}};
 const estrutura={comodos:[principal,...(estoque?[{id:'estoque',retangulo:[6,-5,10,0],preset:'industrial'}]:[])],altura:3.65,espessura:.22,y,laje:.18,sombras,seed};const edif=a.planejar(estrutura);
 // Conservative rectangles protect the primary bench, operator, camera aisle, auxiliary furniture and door sweeps.
 const exclusoes=[rect(0,-.65,4.8,3.5),rect(0,2.45,5.6,4.6),rect(-4.05,3.15,3.5,3.4),rect(4.45,-2.95,2.9,3.7),rect(-4.3,-2.8,2.9,3.8),rect(5,-2.6,2,3.5),rect(0,-4.05,2.3,1.5)];
 const fixos=[{id:'painel',tipo:'painel_ferramentas',x:-1.95,z:-3.8,escala:1.05},{id:'gavetas',tipo:'armario_baixo',x:2.0,z:-3.8,escala:1.05},{id:'carrinho',tipo:'carrinho',x:4.15,z:2.8,escala:.9,yaw:Math.PI/2},{id:'lixeira',tipo:'lixeira',x:-5.05,z:.2,escala:.8}];
 // Fixed props are already placed; validate with same layout planner, then add extras around them.
 const decor={preset:'oficina',area:{centro:[0,0],tamanho:[11.5,9.5]},y,seed,sombras,quantidade:Math.round(6*densidade),densidade:1,distancia:.22,escala:[.65,.85],tipos:['caixote','cilindro_industrial','palete'],exclusoes,fixos};
 const props=d.planejar(decor);const deposito=estoque?{preset:'industrial',area:{centro:[8,-2.5],tamanho:[3.5,4.5]},y,seed:(seed+1)>>>0,sombras,quantidade:0,fixos:[{id:'palete',tipo:'palete',x:8.8,z:-3.8,escala:.9},{id:'caixa',tipo:'caixote',x:8.85,z:-1.25,escala:.9}],exclusoes:[rect(6.85,-2.5,1.25,3.9)],distancia:.25}:null;const stock=deposito?d.planejar(deposito):null;
 const anc={demonstracao:[0,y+1.218,-.65],bancada:[0,y+1.218,-.65],personagem:[-2.05,y,.6],visitante:[2.15,y,.55],entrada:[-3.75,y,3.9],morsa:[-1.4,y+1.218,-.30],centro:[0,y,0],apoio_chao:[0,y,2.6]};
 const cameras={geral:{pos:[4.6,y+3.2,8.5],alvo:[0,y+1.15,-.8],fov:47},bancada:{pos:[0,y+2.05,4.25],alvo:[0,y+1.35,-.65],fov:40},close:{pos:[1.3,y+1.85,1.65],alvo:[0,y+1.48,-.65],fov:37},lateral:{pos:[4.4,y+2.35,-.3],alvo:[0,y+1.45,-.65],fov:42},contraplano:{pos:[-2.2,y+2.55,-3.2],alvo:[0,y+1.35,-.65],fov:44},baixo:{pos:[0,y+.65,3.8],alvo:[0,y+1.25,-.65],fov:43},alto:{pos:[1.8,y+7.8,4.8],alvo:[0,y+1,-.8],fov:48},morsa:{pos:[-1.8,y+1.85,1.3],alvo:[-1.4,y+1.37,-.3],fov:35},estoque:{pos:[7.7,y+2.1,.9],alvo:[8.3,y+1,-2.5],fov:48}};if(!estoque)delete cameras.estoque;
 return freeze({preset,y,estoque,bancada,auxiliares,densidade,seed,sombras,estrutura,edificio:edif,decor,props,deposito,stock,ancoras:anc,cameras});
}
function criar(op={}){
 if(!op.scene?.isScene)fail('scene obrigatória');const {a,d}=deps(),p=planejar(op),scene=op.scene,root=new T.Group(),furniture=new T.Group(),resources=new Set(),mats=new Map(),children=[];root.name='B11:oficina';furniture.name='B11:mobiliario';root.add(furniture);let dead=false,edif,decor,stock,bench=null,jaw=null,vice=null,meshCount=0,abertura=0;const P=palettes[p.preset];const ceilingFixtures=[];
 const live=()=>{if(dead)fail('descartada')};function cleanup(){root.removeFromParent();for(const c of children.reverse())c.descartar();for(const r of resources)r.dispose();resources.clear();}
 function material(c,metal=0){const key=c+':'+metal;if(!mats.has(key)){const m=new T.MeshStandardMaterial({color:c,roughness:metal?.49:.84,metalness:metal});resources.add(m);mats.set(key,m)}return mats.get(key)}let cube,cylinder;
 function group(parent,name,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
 function box(parent,name,c,x,y,z,w,h,l,metal=0){const m=new T.Mesh(cube,material(c,metal));m.name=name;m.position.set(x,y,z);m.scale.set(w,h,l);m.castShadow=m.receiveShadow=p.sombras;parent.add(m);meshCount++;return m}
 function cyl(parent,name,c,x,y,z,r,h,axis='y',metal=.25){const m=new T.Mesh(cylinder,material(c,metal));m.name=name;m.position.set(x,y,z);m.scale.set(r*2,h,r*2);if(axis==='x')m.rotation.z=-Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;m.castShadow=m.receiveShadow=p.sombras;parent.add(m);meshCount++;return m}
 function table(parent,x,y,z,w,h,l,name){const g=group(parent,name,x,y,z);box(g,'tampo',P.wood,0,h-.055,0,w,.11,l);for(const xx of [-w/2+.09,w/2-.09])for(const zz of [-l/2+.09,l/2-.09]){box(g,'pe',P.frame,xx,(h-.11)/2,zz,.12,h-.11,.12,.12);box(g,'sapata',P.dark,xx,.025,zz,.17,.05,.17)}box(g,'travessa',P.edge,0,h-.18,-l/2+.085,w-.18,.14,.10);box(g,'prateleira',P.wood,0,.29,0,w-.24,.08,l-.24);return g}
 try{
  edif=a.criar({scene,...p.estrutura});children.push(edif);root.add(edif.root);decor=d.criar({scene,...p.decor});children.push(decor);root.add(decor.root);if(p.deposito){stock=d.criar({scene,...p.deposito});children.push(stock);root.add(stock.root)}
  cube=new T.BoxGeometry(1,1,1);resources.add(cube);cylinder=new T.CylinderGeometry(.5,.5,1,16);resources.add(cylinder);
  if(p.bancada){bench=table(furniture,0,p.y,-.65,3.45,1.218,1.38,'bancada-principal');vice=group(furniture,'morsa',...p.ancoras.morsa);box(vice,'base',P.dark,0,.045,0,.47,.09,.37,.2);cyl(vice,'rotulo-base',P.frame,0,.095,0,.175,.08);box(vice,'corpo-fixo',P.frame,-.11,.19,0,.23,.15,.26,.15);box(vice,'mordente-fixo',P.steel,-.075,.32,0,.10,.13,.28,.32);box(vice,'guia',P.steel,.09,.16,0,.30,.065,.12,.38);jaw=group(vice,'mordente-movel',.13,0,0);box(jaw,'bloco',P.frame,0,.21,0,.14,.15,.24,.15);box(jaw,'mordente',P.steel,-.015,.32,0,.10,.13,.28,.32);cyl(jaw,'fuso',P.steel,.12,.18,0,.03,.29,'x',.45);cyl(jaw,'manopla',P.dark,.245,.18,0,.022,.29,'z');for(const z of [-.145,.145])cyl(jaw,'ponta',P.accent,.245,.18,z,.037,.055,'z');
   const lamp=group(furniture,'luminaria-bancada',1.38,p.y+1.218,-1.18);cyl(lamp,'base',P.dark,0,.038,0,.14,.076);box(lamp,'haste',P.frame,0,.38,0,.055,.68,.055);box(lamp,'braco',P.frame,-.19,.72,0,.42,.055,.055);box(lamp,'refletor',P.dark,-.39,.68,0,.32,.15,.31);box(lamp,'difusor',P.cream,-.39,.597,0,.29,.025,.27);
   // Small hand tools placed off the central 1.4 x .85 demonstration surface.
   for(let i=0;i<3;i++){const g=group(bench,'chave-'+i,1.27,1.245,-.27+i*.12);g.rotation.y=.14*i;box(g,'haste',P.steel,0,0,0,.32,.036,.045,.35);box(g,'cabeca',P.steel,-.15,0,0,.085,.042,.105,.35)}
  }
  if(p.auxiliares){const side=table(furniture,-4.35,p.y,-2.65,1.85,1.08,1.2,'bancada-secundaria');for(let i=0;i<3;i++){box(side,'bandeja',i%2?P.accent:P.frame,-.56+i*.54,1.14,-.09,.44,.12,.44);for(let j=0;j<3;j++)cyl(side,'bucha',P.steel,-.68+i*.54+j*.11,1.24,-.09,.041,.085,'y',.35)}
   const rack=group(furniture,'estante-componentes',4.55,p.y,-3.05);for(const x of [-.75,.75])for(const z of [-.29,.29])box(rack,'montante',P.frame,x,1.19,z,.075,2.38,.075,.15);for(let i=0;i<4;i++){const h=.19+i*.62;box(rack,'prateleira',P.edge,0,h,0,1.6,.075,.68);for(let j=0;j<3;j++){const x=-.51+j*.51;box(rack,'gaveta',j%2?P.frame:P.accent,x,h+.16,0,.43,.245,.49);box(rack,'etiqueta',P.cream,x,h+.18,.253,.19,.06,.016);}}}
  // High wall luminaires are visual fixtures, not lights. Keep renderer/light ownership outside.
  for(const x of [-3.6,3.6]){ceilingFixtures.push(box(furniture,'luminaria-teto',P.dark,x,p.y+3.52,-.8,2.15,.13,.34),box(furniture,'difusor-teto',P.cream,x,p.y+3.44,-.8,2.02,.045,.28));}
  scene.add(root);
 }catch(e){cleanup();throw e}
 function ancora(id){live();if(!Object.hasOwn(p.ancoras,id))fail('âncora '+id);return [...p.ancoras[id]]}
 function camera(id){live();const c=p.cameras[id];if(!c)fail('câmera '+id);return {pos:[...c.pos],alvo:[...c.alvo],fov:c.fov}}
 function abrir(id,v){live();const room='oficina',side=id==='entrada'?'sul':id==='estoque'&&p.estoque?'leste':null;if(!side)fail('porta '+id);const wall=edif.lado(room,side).find(k=>edif.parede(k).plano.aberturas.some(x=>x.id===id));if(!wall)fail('parede da porta');edif.abrir(wall,id,num(v,'abertura',0,1))}
 function ajustarMorsa(v){live();num(v,'morsa',0,1);if(!jaw)fail('bancada desativada');abertura=v;jaw.position.x=.13+.22*v;return abertura}
 return Object.freeze({version,root,g:root,plano:p,edificio:edif,decoracao:decor,estoque:stock,bancada:bench?Object.freeze({g:bench,apoio:Object.freeze([...p.ancoras.bancada])}):null,morsa:vice,stats:Object.freeze({comodos:edif.stats.comodos,paredes:edif.stats.paredes,props:decor.itens.length+(stock?.itens.length??0),malhasProprias:meshCount}),ancora,camera,abrir,ajustarMorsa,corte(o){live();edif.corte(o);for(const m of ceilingFixtures)m.visible=!(o?.tetos??[]).includes('oficina')},posicionar(obj,id,offset=0){live();const q=ancora(id);num(offset,'offset',-100,100);if(!obj?.position?.set)fail('objeto');obj.position.set(q[0],q[1]+offset,q[2]);return obj},descartar(){if(!dead){dead=true;cleanup()}}});
}
K.MPOficinaV2=Object.freeze({version,presets:palettes,planejar,criar});
})();
