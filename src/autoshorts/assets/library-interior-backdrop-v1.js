/* Exterior depth behind open interior sets, using admitted library buildings/sky. */
;(function(){'use strict';
const mount=CENA.montar,frame=CENA.cena;let atmosphere;
CENA.montar=function(){
 const result=mount.apply(this,arguments),stage=K.scene.getObjectByName('autoshorts-selected-scenery');
 if(!stage||!K.MPCidadeV1||!K.MPAtmosferaV1)return result;
 stage.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(stage);
 if(b.isEmpty())return result;
 const c=b.getCenter(new THREE.Vector3()),z=b.min.z-18,y=b.min.y-.04;
 // Outside footprint only: no second floor under the selected room.
 const ground=new THREE.Mesh(new THREE.BoxGeometry(1400,.08,700),new THREE.MeshStandardMaterial({color:0x899779,roughness:1}));
 ground.name='interior-exterior-ground';ground.position.set(c.x,y-.04,b.min.z-350);ground.receiveShadow=true;K.scene.add(ground);
 const road=new THREE.Mesh(new THREE.BoxGeometry(160,.03,5),new THREE.MeshStandardMaterial({color:0x626866,roughness:1}));
 road.name='interior-exterior-street';road.position.set(c.x,y+.02,z+5);K.scene.add(road);
 for(const [i,x] of [-24,-12,4,18,31].entries())K.MPCidadeV1.criarEdificio({scene:K.scene,x:c.x+x,y,z:z-5-(i%2)*5,largura:7,profundidade:6,altura:4.5+(i%3),cor:[0xc7b497,0xa7b9ad,0xd1ac96][i%3],sombras:true});
 CENA.environmentLayout?.group?.traverse(n=>{if(n.name==='background-wall')n.visible=false;});
 atmosphere=K.MPAtmosferaV1.criar({scene:K.scene,cobertura:true,presetCeu:'campo',hora:12,clima:'limpo',particulas:0,iluminacao:false,neblina:false});
 atmosphere.cobertura.configurar({densidade:.62,horizonte:0});
 const horizon=new THREE.Color(0xc8d1c1);K.scene.fog=new THREE.Fog(horizon,90,450);
 atmosphere.cobertura.sky.material.uniforms.uHorizon.value.copy(horizon);
 atmosphere.cobertura.sky.material.uniforms.uBelow.value.copy(horizon);
 window.AUTOSHORTS_INTERIOR_BACKDROP={houses:5,street:true,source:'library',outsideRoomFootprint:true};
 return result;
};
CENA.cena=function(t){const result=frame.apply(this,arguments);atmosphere?.atualizar(Math.max(0,Number(t)||0));
 if(atmosphere){atmosphere.cobertura.configurar({densidade:.62,horizonte:0});
  atmosphere.cobertura.sky.material.uniforms.uHorizon.value.copy(K.scene.fog.color);
  atmosphere.cobertura.sky.material.uniforms.uBelow.value.copy(K.scene.fog.color);}
 return result;};
})();
