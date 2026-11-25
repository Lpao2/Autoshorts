/* Give outdoor compositions one surrounding floor, with room for native surfaces. */
;(function () {
 'use strict';
 const T = window.THREE;

 function assignGround(terrain, layout, keepNativeFloor) {
  const stage = K.scene.getObjectByName('autoshorts-selected-scenery');
  let hiddenSecondarySurfaces = 0;
  stage?.traverse(node => {
   if (node.isMesh && node.name === 'A02_Superficie') {
    node.visible = false;
    hiddenSecondarySurfaces++;
   }
  });

  const plot = keepNativeFloor && layout?.stats?.sourceFloor;
  if (plot) {
   // Keep the measured plot material and cut its exact footprint out of the continuation.
   window.AutoShortsFloorsV1.mask(terrain.mesh, [plot]);
  }
  return {hiddenSecondarySurfaces, nativePlot: Boolean(plot)};
 }

 function cranePosition(box, z, ground) {
  const pose = CENA.sceneryPose;
  if (!pose) return box.max.x + 5;
  const camera = K.camera.clone();
  K.direcaoVisualV1.transition(camera,pose,pose,0);
  const candidates = [3,5,7].flatMap(gap => [box.min.x-gap, box.max.x+gap]);
  const score = x => {
   const mast = new T.Vector3(x,ground(x,z)+5.1,z).project(camera);
   return Math.abs(Math.abs(mast.x)-.68) + 4*Math.max(0,Math.abs(mast.y)-.75);
  };
  return candidates.reduce((best,x) => score(x)<score(best) ? x : best);
 }

 function worksite(box, ground, addActor) {
  const x = (box.min.x + box.max.x) / 2;
  const z = box.min.z - 4.4;
  CENA.environmentLayout?.group?.traverse(node => {
   if (['wall-skirting','background-light','secondary-storage'].includes(node.name)) node.visible = false;
  });

  const fence = K.MPCercasPortoesMurosV1.criar({
   scene: K.scene, tipo: 'ripado', altura: 1.72, passo: 2.2, lod: 'baixo',
   pontos: [[x-10,z+2.8], [x-10,z-3.1], [x+10,z-3.1]],
   superficie: {altura:ground}, sombras: false,
  });
  const craneZ = z - 4.8;
  const craneX = cranePosition(box, craneZ, ground);
  const crane = K.MPCanteiroObrasV1.criarGrua({
   scene: K.scene, preset: 'industrial', x: craneX, y: ground(craneX,craneZ), z: craneZ,
   carga: false, giro: craneX>x ? -20 : 160, carro: .45, descida: .08, sombras: false,
  });
  // This is a backdrop prop. Fit a compact tower without another building or deck.
  crane.root.scale.setScalar(.82);

  const props = K.MPDecoracaoIndustrialV1.criarLote({
   scene: K.scene, lod: 'baixo', sombras: false,
   itens: [
    ['palete',5.3,1.25], ['caixote_metal',6.3,1.05], ['palete',7.3,.95],
    ['cone_seguranca',4.9,2.8], ['cone_seguranca',6.6,2.8],
    ['barreira',8.6,2.1],
   ].map(([tipo,dx,dz]) => ({tipo,posicao:[x+dx,ground(x+dx,z+dz),z+dz]})),
  });
  const resident = CENA.selectedCast?.actor === 'MPCozyEngenheiraCivilV1'
   ? 'MPCozyProfissionalConstrucaoV1' : 'MPCozyEngenheiraCivilV1';
  addActor(resident, x+5.9, ground(x+5.9,z-.5), z-.5, -.75, 'observar', 1.7);

  return {fencePosts:fence.stats.postes, props:props.stats.itens, crane:true};
 }

 window.AutoShortsWorldV3 = {assignGround, worksite};
})();
