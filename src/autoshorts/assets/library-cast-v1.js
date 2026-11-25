/* Native factories supply real scenery and the actor chosen by the director. */
;(function(){'use strict';
const cfg=__CAST_CONFIG__,T=window.THREE,original=CENA.montar,originalFrame=CENA.cena;
let sceneryStage,building,scenery;
CENA.montar=function(timeline){
 const base=K[cfg.base_actor],chosen=K[cfg.actor.id];
 if(typeof chosen?.criar!=='function')throw Error('Selected actor factory unavailable');
 const create=base.criar;let result;
 // Native factory objects may be frozen: swap the namespace object temporarily,
 // never edit either factory or its implementation.
 K[cfg.base_actor]={...base,criar:opts=>{
  const actor=chosen.criar(opts);return window.AutoShortsPlaceActorV1?.(actor)||actor;
 }};
 try{result=original.apply(this,arguments);}finally{K[cfg.base_actor]=base;}
 const actor=CENA.atoresNarrativos?.protagonista,objects=CENA.objetosNarrativos||{};
 const focus=new T.Box3();
 for(const [id,obj] of Object.entries(objects)){
  if(['personagem','esquerda','direita','mecanismo'].includes(id)||!obj?.isObject3D)continue;
  const box=new T.Box3().setFromObject(obj);if(!box.isEmpty())focus.union(box);
 }
 if(focus.isEmpty()&&objects.mecanismo)focus.setFromObject(objects.mecanismo);
 if(actor?.g)focus.union(new T.Box3().setFromObject(actor.g));
 const layout=CENA.environmentLayout;
 const oldChildren=new Set(K.scene.children),fac=K[cfg.scene.factory];
 if(typeof fac?.criar!=='function')throw Error('Selected scenery factory unavailable');
 const opts={scene:K.scene,THREE:T,K,renderer:K.renderer,camera:K.camera,dependencias:{},modulos:{}};
 for(const ns of cfg.scene.dependencies){if(!K[ns])throw Error('Scenery dependency unavailable: '+ns);opts[ns]=opts.dependencias[ns]=opts.modulos[ns]=K[ns];}
 const built=fac.criar(opts),root=built?.g||built?.grupo||built?.root||built?.objeto;
 scenery=built;
 building=Object.values(built||{}).find(x=>typeof x?.sugerirCorte==='function'&&x?.plano?.comodos);
 if(root?.isObject3D&&!root.parent)K.scene.add(root);
 const nodes=K.scene.children.filter(n=>!oldChildren.has(n));
 if(!nodes.length)throw Error('Selected scenery produced no scene nodes');
 const stage=new T.Group();stage.name='autoshorts-selected-scenery';K.scene.add(stage);
 sceneryStage=stage;
 for(const n of nodes)stage.attach(n);
 const box=new T.Box3().setFromObject(stage),size=box.getSize(new T.Vector3());
 if(box.isEmpty()||!Number.isFinite(size.x)||size.x<=0)throw Error('Scenery bounds invalid');
 const span=focus.getSize(new T.Vector3()),center=focus.getCenter(new T.Vector3());
 const scale=Math.max(.15,Math.min(2,Math.max(16,span.x*2)/size.x));stage.scale.setScalar(scale);
 // Place the complete scene behind the educational foreground, avoiding machine
 // and actor occlusion while keeping the original guaranteed floor/supports.
 stage.position.set(center.x-(box.min.x+box.max.x)*.5*scale,
   (layout?.stats?.sourceFloor?.max?.y??focus.min.y)-(building?building.plano.y:box.min.y)*scale,
   focus.min.z-.8-box.max.z*scale);
 stage.updateWorldMatrix(true,true);
 if(layout?.group)layout.group.traverse(n=>{
   if(n.name==='background-wall'){
    const rear=new T.Box3().setFromObject(stage).min.z-.5;
    const point=n.getWorldPosition(new T.Vector3());point.z=rear;
    n.position.copy(n.parent.worldToLocal(point));
   }else if(/wall-skirting|wall-column|background-light|ceiling-beam|secondary-storage/.test(n.name))n.visible=false;
 });
 CENA.selectedCast={actor:cfg.actor.id,scene:cfg.scene.id,model:cfg.model_id};
 window.AUTOSHORTS_CAST_SETUP={...CENA.selectedCast,nodes:nodes.length,scale,position:stage.position.toArray(),mode:'contextual-background',source_hashes:cfg.scene.sources.map(x=>x.sha256)};
 return result;
};
CENA.cena=function(){
 const result=originalFrame.apply(this,arguments);
 if(building&&sceneryStage){
  // Use the library's architectural cutaway API. A closed front wall otherwise
  // hides the very furniture and workshop that the director selected.
  const room=building.plano.comodos[0],camera=sceneryStage.worldToLocal(K.camera.position.clone());
  const goal=[(room.x0+room.x1)/2,building.plano.y+1.1,(room.z0+room.z1)/2];
  const cut=building.sugerirCorte(camera.toArray(),goal);
  if(cfg.scene.setting!=='interior')cut.tetos=building.plano.comodos.filter(r=>r.teto).map(r=>r.id);
  if(typeof scenery.corte==='function')scenery.corte(cut);else building.corte(cut);
  window.AUTOSHORTS_CAST_CUT=cut;
 }
 return result;
};
})();
