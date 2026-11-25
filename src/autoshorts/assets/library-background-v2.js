/* A fixed, inhabited background outside the subject's footprint. */
;(function () {
 'use strict';
 const T = window.THREE;
 const draw = CENA.cena;
 let actors = [];

 function addActor(id, x, y, z, yaw, action, phase) {
  const factory = K[id];
  const duration = factory?.duracoes?.[action];
  if (!factory?.criar || !Number.isFinite(duration)) return;
  const rig = factory.criar({rotacaoY: yaw});
  // The library rigs use local ground at y=0. The parent owns site placement.
  const anchor = new T.Group();
  anchor.name = 'background-' + id;
  anchor.position.set(x, y, z);
  anchor.add(rig.g);
  K.scene.add(anchor);
  rig.g.traverse(node => {
   if (node.isMesh) node.castShadow = false;
  });
  actors.push({id, rig, action, duration, phase});
 }

 function birds(x, z, ground) {
  addActor('MPCozyPardalV1', x, ground(x, z), z, -.45, 'bicar_solo', 1.2);
  addActor('MPCozyPardalV1', x + .7, ground(x + .7, z + .45), z + .45, .5, 'inclinar_cabeca', 2.6);
 }

 function pasture(box, ground) {
  const x = box.getCenter(new T.Vector3()).x + 3;
  const z = box.min.z - 5.5;
  const fence = K.MPCercasPortoesMurosV1.criar({
   scene: K.scene, tipo: 'rural', altura: .86, passo: 2.4, lod: 'baixo',
   pontos: [[x-5.5,z+3], [x+5.5,z+3], [x+5.5,z-3], [x-5.5,z-3]],
   fechado: true, superficie: {altura: ground}, sombras: false,
  });
  addActor('MPCozyVacaV1', x-1.9, ground(x-1.9,z+.45), z+.45, .7, 'atencao', .5);
  addActor('MPCozyVacaV1', x+2, ground(x+2,z-.7), z-.7, -1.05, 'mover_cauda', 3.5);
  birds(x - 3.5, z + 3.7, ground);
  const props = K.MPDecoracaoRuralV1.criarLote({
   scene: K.scene, lod: 'baixo', sombras: false,
   itens: [
    {tipo:'fardo_feno', posicao:[x+3.7,ground(x+3.7,z-1.8),z-1.8]},
    {tipo:'fardo_feno', posicao:[x+4.5,ground(x+4.5,z-1.6),z-1.6]},
   ],
  });
  // Group vegetation along one side of the pasture so it reads as a boundary.
  const grove = [
   [-7.5,-5.8,'arvore_frondosa',1.1], [-5.8,-7.1,'arvore_frondosa',.86],
   [-8.9,-7.8,'arvore_frondosa',.96], [-5,-4.7,'arbusto',.74],
   [-7,-4.4,'arbusto',.9],
  ];
  for (const [i, [dx,dz,species,scale]] of grove.entries()) {
   K.MPVegetacaoV1.criarEspecime({scene:K.scene, especie:species, x:x+dx, z:z+dz,
    y:ground(x+dx,z+dz), escala:scale, seed:91+i, sombras:false});
  }
  return {fencePosts: fence.stats.postes, props: props.stats.itens, grove: grove.length};
 }

 function slab(name, color, x, top, z, width, depth) {
  const mesh = new T.Mesh(
   new T.BoxGeometry(width, .14, depth),
   new T.MeshStandardMaterial({color, roughness: 1}),
  );
  mesh.name = name;
  mesh.position.set(x, top - .07, z);
  mesh.receiveShadow = true;
  K.scene.add(mesh);
 }

 function neighborhood(box, ground) {
  const x = box.getCenter(new T.Vector3()).x, z = box.min.z - 7;
  const y = ground(x, z);
  slab('background-street', 0x616963, x, y + .022, z, 32, 3.8);
  const walkZ = z - 2.6, walkY = y + .13;
  slab('background-sidewalk', 0xa8a994, x, walkY, walkZ, 32, 1.5);
  // Keep the backdrop buildings to the sides of the cutaway's silhouette.
  const houses = [
   [-10, -10.2, 0xb0bcaa, 3.6], [8.8, -11.7, 0xc0af96, 3.45], [17, -15.0, 0xa5b7ad, 4.0],
  ];
  for (const [offset, depth, color, height] of houses) {
   const px = x + offset, pz = z + depth;
   K.MPCidadeV1.criarEdificio({scene:K.scene, x:px, y:ground(px,pz), z:pz,
    largura:5.5, profundidade:5, altura:height, cor:color, sombras:false});
  }
  const host = CENA.selectedCast?.actor;
  const residents = ['MPCozyApresentadorCuriosoV1', 'MPCozyApresentadoraCuriosaV1'].filter(id => id !== host);
  for (const [i, id] of residents.entries()) {
   addActor(id, x + (i === 0 ? -6.5 : 6.8), walkY, walkZ, i === 0 ? 1.2 : -.8, 'observar', i * 2.4);
  }
  return {houses: houses.length, sidewalk: true};
 }

 function mount(terrain, place) {
  actors = [];
  const subject = CENA.scenerySubject;
  const box = subject?.isObject3D ? new T.Box3().setFromObject(subject) : new T.Box3();
  if (box.isEmpty()) return {place, actors: []};
  const physicalFloor = CENA.environmentLayout?.stats?.sourceFloor?.max?.y ?? 0;
  const ground = (x,z) => terrain.amostra(x,z)?.y ?? physicalFloor;
  let context = {};
  if (place === 'pasture') context = pasture(box, ground);
  else if (place === 'neighborhood') {
   CENA.environmentLayout?.group?.traverse(node => {
    if (['wall-skirting','background-light','secondary-storage'].includes(node.name)) node.visible = false;
   });
   context = neighborhood(box, ground);
  }
  else if (place === 'birds') birds(box.max.x + 1.7, box.min.z - 1.7, ground);
  return {place, ...context, actors: actors.map(actor => actor.id)};
 }

 CENA.cena = function (time) {
  const result = draw.apply(this, arguments);
  for (const {rig, action, duration, phase} of actors) {
   const clock = (Math.max(0, time) + phase) % (duration + 4.5);
   rig.atuar(action, Math.min(clock,duration), {duracao:duration,intensidade:.42});
  }
  return result;
 };

 window.AutoShortsBackgroundV2 = {mount};
})();
