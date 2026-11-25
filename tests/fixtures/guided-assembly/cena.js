(function(){const T=THREE;let rotor;
window.CENA={objetosNarrativos:{},atoresNarrativos:{},montar(){
 const base=new T.Mesh(new T.BoxGeometry(1.8,.15,1),new T.MeshStandardMaterial({color:0x476876}));base.position.y=.075;
 const motor=new T.Group();motor.position.y=.45;
 const body=new T.Mesh(new T.CylinderGeometry(.3,.3,.6,24),new T.MeshStandardMaterial({color:0xedac46}));body.rotation.z=Math.PI/2;motor.add(body);
 rotor=new T.Mesh(new T.BoxGeometry(.1,.45,.1),new T.MeshStandardMaterial({color:0xffffff}));rotor.position.x=.35;motor.add(rotor);
 const floor=new T.Mesh(new T.BoxGeometry(6,.1,6),new T.MeshStandardMaterial({color:0x8d9ba3}));floor.position.y=-.05;
 K.scene.add(base,motor,floor,new T.HemisphereLight(0xffffff,0x647082,2));
 for(const [id,obj]of Object.entries({base_real:base,motor_real:motor})){K.nomear(id,obj);K.lugar(obj);}
 CENA.objetosNarrativos={base_real:base,motor_real:motor};
 CENA.espaco={version:1,pairs:[],supports:[{id:'base_floor',object:base,surface:{object:floor,area:[-3,-3,3,3],y:.05}},{id:'motor_base',object:motor,surface:{object:base,area:[-.9,-.5,.9,.5],y:.075}}]};
},cena(t){K.camera.position.set(3,2.8,5);K.camera.lookAt(0,.5,0);K.camera.updateMatrixWorld(true);rotor.rotation.x=K.montagemGuiadaV1.mount().elapsed('motor',t)*3;}};
})();
