/* Open kitchen and a real service patio, with detached scenery behind the opening. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, material, box, cylinder, mesh, use, enabled } = host;
    const rear = -3.68;
    host.sky({ top: '#85afcb', horizon: '#dce9df', cloudColor: '#fff3dd',
      clouds: .64, fogNear: 37, fogFar: 112 });
    const room = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 18.9, height: 3.87, bay: [-5.8, 2.35], sill: .11, head: 3.25, panes: 3,
      floor: 0xb6af9d, tile: 1.12, exterior: 0x91a578, wall: 0xc6c3ac, trim: 0x637f73,
    });
    const ceramic = material(0xc9caba), frame = material(0x708778);
    box(room, 'viga-da-cozinha', [-2.3, y + 3.69, rear + .85], [11.32, .17, 1.86], frame);
    box(room, 'soleira-da-area-de-servico', [-1.66, y + .022, rear + .18], [7.52, .048, .48], ceramic);
    if (enabled('equipamentos')) {
      const appliances = layer('cozinha');
      for (const [tipo, x, z, scale] of [
        ['pia', -3.10, rear + .75, 1.29], ['armario', -4.34, rear + .75, 1.18],
        ['fogao', -5.36, rear + .83, 1.22], ['geladeira', -6.50, rear + .83, 1.21],
        ['armario', 3.25, rear + .79, 1.15],
      ]) {
        const item = use(appliances, K.MPCozinhaV1.criarEquipamento({
          scene, tipo, preset: 'classica', escala: scale, sombras: false,
        }), 'MPCozinhaV1.criarEquipamento');
        item.root.position.set(x, y, z);
      }
    }
    const yard = layer('quintal');
    use(yard, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'rural', altura: 1.06, passo: 1.68, lod: 'baixo',
      pontos: [[-11.7, -6.8], [-11.7, -12.4], [10.9, -12.4]],
      superficie: { altura: () => y }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    AutoShortsKitArchitectureV1.trees(host, yard, () => y, [
      [-7.68, -9.6, .92], [-1.15, -12.4, .91], [6.2, -10.0, .82],
      [-5.8, -11.13, .70, 'arbusto'], [3.3, -10.7, .78, 'arbusto'],
    ]);
    for (const [x, z, tint] of [[-7.2, -19.1, 0xb2b8aa], [4.53, -18.45, 0xc8b59e]]) {
      const house = K.casa();
      house.position.set(x, y, z);
      const wall = material(tint);
      house.traverse(node => {
        if (node.isMesh && node.material === house.userData.matParede) node.material = wall;
      });
      AutoShortsKitWorldV1.nativeProp(host, yard, house, 'K.casa');
    }
    if (enabled('lavanderia')) {
      const work = layer('lavanderia');
      box(work, 'piso-da-lavanderia', [-3.4, y + .044, -5.85], [8.2, .089, 3.70], ceramic);
      const appliance = material(0xb7c6bf), dark = material(0x52696a);
      const glass = material(0x667e86, { metalness: .22, roughness: .44 });
      const washerX = -4.75, washerZ = -6.15;
      box(work, 'lavadora', [washerX, y + .58, washerZ], [.889, .99, .83], appliance);
      mesh(work, new T.CylinderGeometry(.284, .284, .069, 18), dark,
        [washerX, y + .56, washerZ + .425], 'aro-da-lavadora').rotation.x = Math.PI / 2;
      mesh(work, new T.CylinderGeometry(.21, .21, .057, 16), glass,
        [washerX, y + .56, washerZ + .47], 'vidro-da-lavadora').rotation.x = Math.PI / 2;
      box(work, 'comandos-da-lavadora', [washerX, y + .953, washerZ + .423], [.72, .103, .044], dark);
      const tap = use(work, K.MPCozinhaV1.criarEquipamento({
        scene, tipo: 'pia', preset: 'classica', sombras: false,
      }), 'MPCozinhaV1.criarEquipamento');
      tap.root.position.set(-3.50, y + .089, -6.2);
      for (const x of [-5.85, -.55]) {
        cylinder(work, 'poste-do-varal', [x, y + .10, -7.68], [x, y + 2.25, -7.68], .035, frame);
      }
      cylinder(work, 'corda-do-varal', [-5.85, y + 2.23, -7.68], [-.55, y + 2.17, -7.68], .012, dark, 6);
      const cloth = [material(0xdbd5bd), material(0x81a29b), material(0xb99b87)];
      for (const [i, x] of [-4.78, -3.75, -2.70].entries()) {
        const hanger = new T.Group();
        hanger.position.set(x, y + 2.19, -7.68);
        hanger.userData.kitMotion = 'roupa-no-varal-' + (i + 1);
        work.add(hanger);
        box(hanger, 'tecido', [0, -.333, 0], [i === 1 ? .83 : .62, .666, .035], cloth[i]);
        host.updates.push(t => { hanger.rotation.x = .17 + .11 * Math.sin(t * 1.23 + i * 1.5); });
      }
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-24, 7.2, -42.5, 12], [-4, 7.8, -48.5, 13.4], [23.8, 9.4, -55.4, 16.3],
    ]);
    Object.assign(host.anchors, {
      pia: [-3.10, y, rear + .75], porta: [-1.66, y, rear],
      lavanderia: [-3.4, y, -5.85], quintal: [0, y, -9.2],
    });
  }
  AutoShortsSceneKitsV1.register('cozinha-quintal-servico', create);
})();
