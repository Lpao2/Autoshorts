let actor,center,dist;
window.CENA={montar(){actor=K.MPVoxelTartarugaAquaticaV2.criar();K.scene.add(actor.g);this.objetosNarrativos={personagem:actor.g};
const b=new THREE.Box3().setFromObject(actor.g),s=b.getSize(new THREE.Vector3());center=b.getCenter(new THREE.Vector3());dist=Math.max(s.x,s.y,s.z)*2.5;
const floor=new THREE.Mesh(new THREE.BoxGeometry(20,.1,20),new THREE.MeshStandardMaterial({color:0xd5cab4}));floor.position.y=b.min.y-.05;K.scene.add(floor);
K.scene.add(new THREE.HemisphereLight(0xfff4e2,0x364752,2));const l=new THREE.DirectionalLight(0xffedcd,3);l.position.set(3,6,5);K.scene.add(l);},cena(t){actor.restaurarPose();
const names=actor.capacidades;const action=names.includes('repouso')?'repouso':names.includes('respirar')?'respirar':names[0];actor.atuar(action,t%3,{duracao:3,intensidade:.6});
K.camera.position.copy(center).add(new THREE.Vector3(.65*dist,.3*dist,dist));K.camera.lookAt(center);}};