/* Real library terrain, houses, trees and atmospheric sky around the cutaway. */
;(function(){'use strict';
const cfg=__WORLD_CONFIG__,T=window.THREE,mount=CENA.montar,frame=CENA.cena;
// Previously frozen V2 plans did not carry an explicit composition contract.
// They must not acquire generic vegetation/buildings on a later compilation.
cfg.vegetation=cfg.vegetation??'none';cfg.buildings=cfg.buildings??'none';cfg.sky=cfg.sky??'day';
let atmosphere,terrain;
CENA.montar=function(timeline){
 const result=mount.apply(this,arguments),layout=CENA.environmentLayout;
 const hiddenSourceFloors=window.AutoShortsFloorsV1?.hideSource(K.scene,layout)||0;
 const y=layout?.stats?.sourceFloor?.max?.y??0;
 terrain=K.MPTerrenoContinuoV1.criar({scene:K.scene,preset:cfg.profile==='industrial'?'neutro':cfg.profile==='coastal'?'seco':'campo',y,raio:700,amplitude:.6,seed:29,
  areaPlana:{centro:[0,0],tamanho:[54,48],y,transicao:18,recorte:false},
  resolucao:{nucleo:45,passo:2,passoDistante:30}});
 // A real, continuous surface replaces the apparent empty edge around the set.
 if(layout?.group)layout.group.traverse(n=>{if(/background-wall|wall-column|ceiling-beam/.test(n.name))n.visible=false;});
 K.scene.traverse(n=>{
  if(n.name?.startsWith('contextual-sky-'))n.visible=false;
  if(['expanded-physical-floor','continuous-floor','floor-joints'].includes(n.name)){
   if(window.AutoShortsFloorsV1)window.AutoShortsFloorsV1.hide(n);
   else for(const mat of (Array.isArray(n.material)?n.material:[n.material]).filter(Boolean)){mat.transparent=true;mat.opacity=0;mat.depthWrite=false;}
  }
 });
 if(cfg.sky==='day'){
 atmosphere=K.MPAtmosferaV1.criar({scene:K.scene,cobertura:true,presetCeu:'campo',
   hora:12,clima:'limpo',particulas:0,iluminacao:false,neblina:false,vento:[.4,.1]});
 if(K.domo)K.domo.visible=false;
 atmosphere.cobertura.configurar({densidade:.62});
 // The real 3D landscape supplies the skyline. Do not stack the old stepped
 // shader ridges on top of it or leave a blue strip under a distant ground edge.
 const horizon=new T.Color(0xc8d1c1);
 K.scene.fog=new T.Fog(horizon,90,450);
 atmosphere.cobertura.configurar({horizonte:0});
 atmosphere.cobertura.sky.material.uniforms.uHorizon.value.copy(horizon);
 atmosphere.cobertura.sky.material.uniforms.uBelow.value.copy(horizon);
 }
 const houses=[];
 if(cfg.buildings==='library_neighborhood')for(const [i,x,z] of [[0,-16,-28],[1,15,-30],[2,-25,5],[3,26,-5]]){
  const ground=terrain.amostra(x,z)?.y??y;
  const a=K.MPCidadeV1.criarEdificio({scene:K.scene,x,y:ground,z,largura:7,profundidade:6,
    altura:4.3+i*.35,cor:[0xc7b497,0xa7b9ad,0xd1ac96,0xb0bdc4][i],sombras:true});houses.push(a);
 }
 let trees=0;
 for(let i=0;i<(cfg.vegetation==='none'?0:18);i++){
  const angle=(i/18)*Math.PI*2,r=cfg.profile==='natural'?30:39;
  const x=Math.cos(angle)*r,z=Math.sin(angle)*r;
  const ground=terrain.amostra(x,z)?.y??y;
  const a=cfg.vegetation==='acacia'?K.MPSavanaV1.criarArvore({scene:K.scene,x,y:ground,z,escala:1.3,seed:50+i,sombras:true}):
    K.MPVegetacaoV1.criarEspecime({scene:K.scene,especie:cfg.vegetation,x,y:ground,z,escala:1.3,seed:50+i,sombras:true});
  if(a)trees++;
 }
 const exclusions=[{tipo:'retangulo',centro:[0,0],tamanho:[14,12]}];
 const set=K.scene.getObjectByName('autoshorts-selected-scenery');
 if(set){const b=new T.Box3().setFromObject(set),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
  exclusions.push({tipo:'retangulo',centro:[c.x,c.z],tamanho:[s.x+1,s.z+1]});}
 for(const [x,z] of [[-16,-28],[15,-30],[-25,5],[26,-5]])exclusions.push({tipo:'retangulo',centro:[x,z],tamanho:[9,8]});
 const grass=cfg.vegetation==='none'?null:K.MPVegetacaoV1.criar({scene:K.scene,superficie:terrain,area:{centro:[0,0],tamanho:[70,70]},
  mistura:{graminea:1},quantidade:2500,densidade:1,escala:[.35,.65],exclusoes:exclusions,distancia:.05,seed:71});
 window.AUTOSHORTS_WORLD_SETUP={profile:cfg.profile,houses:houses.length,trees,grass:grass?.stats?.aceitos,
  terrainRadius:700,sky:atmosphere?'MPAtmosferaV1 + MPCoberturaVisualV1':false,lightingPreserved:true,
  floorOwnership:{hiddenSourceFloors},horizon:'physical-landscape-with-distance-fog'};
 return result;
};
CENA.cena=function(tc){const result=frame.apply(this,arguments);atmosphere?.atualizar(Math.max(0,Number(tc)||0));
 if(atmosphere){atmosphere.cobertura.configurar({densidade:.62,horizonte:0});
  atmosphere.cobertura.sky.material.uniforms.uHorizon.value.copy(K.scene.fog.color);
  atmosphere.cobertura.sky.material.uniforms.uBelow.value.copy(K.scene.fog.color);}
 return result;};
})();
