/* Interior continuity uses the selected room's material, never a generic outdoor campus. */
;(function(){'use strict';
const mount=CENA.montar;
CENA.montar=function(){
 const result=mount.apply(this,arguments),stage=K.scene.getObjectByName('autoshorts-selected-scenery');
 const layout=CENA.environmentLayout;let wall,floor;
 stage?.traverse(n=>{
  if(n.isMesh&&n.material&&!Array.isArray(n.material)){
   if(!wall&&/parede/.test(n.name))wall=n.material;
   if(/revestimento:1/.test(n.name)||(!floor&&/piso|laje/.test(n.name)))floor=n.material;
  }
 });
 layout?.group?.traverse(n=>{
  if(n.name==='background-wall'){
   n.visible=true;if(wall)n.material=wall.clone();
   n.scale.x=Math.max(n.scale.x,200);n.scale.y=Math.max(n.scale.y,30);
  }
  if(n.name==='continuous-floor'&&floor)n.material=floor.clone();
 });
 K.scene.traverse(n=>{
  if(floor&&n.name==='expanded-physical-floor')n.material=floor.clone();
  if(n.name?.startsWith('contextual-sky-'))n.visible=false;
 });
 if(K.domo)K.domo.visible=false;
 if(wall)K.scene.background=wall.color.clone();
 window.AUTOSHORTS_WORLD_SETUP={profile:'selected-interior',scene:CENA.selectedCast?.scene,
  genericHouses:0,genericTrees:0,sky:false,continuityMaterialFromLibrary:!!wall};
 return result;
};
})();
