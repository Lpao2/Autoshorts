/* Fictional aircraft maintenance base, with an open hangar and a marked apron. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, mesh, cylinder, use } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({
      top: '#78a9ca', horizon: '#d8e6e1', cloudColor: '#fcf5e9',
      clouds: .64, fogNear: 40, fogFar: 138,
    });
    const site = style.terrain(host, {
      preset: 'neutro', relief: .7, flat: [89, 104],
      colors: { baixo: '#a1ad81', alto: '#b5bc91', sombra: '#869470', seco: '#c9ba95' },
    });
    const apron = layer('patio');
    const concrete = material(0x899895), asphalt = material(0x677776);
    const line = material(0xdec580), white = material(0xdce2d7);
    style.pavement(host, apron, site, 0, -17.5, 72, 52, concrete);
    box(apron, 'pista-ao-fundo', [0, y + .017, -32.5], [70, .035, 8.8], asphalt);
    style.lines(host, apron, y + .035, -32.5, 68, 8.0, white);
    style.lines(host, apron, y, -5.7, 53, 3.25, line);
    for (const x of [-27, -15, -3, 9, 21]) {
      box(apron, 'junta-do-concreto', [x, y + .0025, -9.5], [.036, .005, 33], asphalt);
    }

    const hangar = layer('hangar');
    const back = -18.5, front = -11.4, x0 = -4.35, w = 16.4, spring = 3.7;
    const wall = material(0xc1c9c5), frame = material(0x59797e);
    const roofing = material(0x6a858b, { metalness: .34 });
    const glass = material(0x94b1bc, { metalness: .18, roughness: .42 });
    const door = material(0x85979a);
    const crown = (u, inner) => spring + 1.62 * Math.sqrt(Math.max(0, 1 - (u / (w / 2)) ** 2)) - inner;
    const arch = new T.Shape();
    for (let i = 0; i <= 16; i++) {
      const u = -w / 2 + w * i / 16;
      if (!i) arch.moveTo(u, crown(u, 0)); else arch.lineTo(u, crown(u, 0));
    }
    for (let i = 16; i >= 0; i--) {
      const u = -w / 2 + w * i / 16;
      arch.lineTo(u, crown(u, .19));
    }
    arch.closePath();
    mesh(hangar, new T.ExtrudeGeometry(arch, { depth: front - back + .42, bevelEnabled: false }),
      roofing, [x0, y, back - .25], 'cobertura-curva');
    box(hangar, 'fundo-do-hangar', [x0, y + 1.83, back], [w, 3.66, .28], wall);
    for (const side of [-1, 1]) {
      const wallX = x0 + side * (w / 2 - .1);
      box(hangar, 'lateral-do-hangar', [wallX, y + 1.83, (back + front) / 2], [.23, 3.66, front - back], wall);
      box(hangar, 'batente-do-portao', [wallX, y + 1.83, front + .08], [.27, 3.66, .28], frame);
      const doorX = x0 + side * (w / 2 - 1.57);
      for (let i = 0; i < 6; i++) {
        box(hangar, 'painel-do-portao', [doorX, y + .36 + i * .55, front + .07],
          [2.86, .53, .20], i % 2 ? door : frame);
      }
    }
    box(hangar, 'travessa-do-hangar', [x0, y + spring - .12, front + .02], [w, .18, .28], frame);
    for (const x of [-8.9, -5.8, -2.7, .4]) {
      box(hangar, 'janela-de-fundo', [x, y + 2.53, back + .154], [1.9, .6, .022], glass);
    }
    if (enabled('aeronave')) {
      const aircraft = use(layer('aeronave'), K.MPHangarAeronauticoV1.criarAviao({
        scene, x: 1.65, y: y + .013, z: -10.2, rpm: 0, preset: 'moderno', sombras: false,
      }), 'MPHangarAeronauticoV1.criarAviao');
      aircraft.root.scale.setScalar(.76);
      aircraft.root.rotation.y = -.59;
    }
    if (enabled('servico')) {
      const service = layer('servico');
      style.industrial(host, service, [
        ['cone_seguranca', -2.5, y, -7.8, .82], ['cone_seguranca', 4.2, y, -7.1, .84],
        ['carrinho_carga', -6.7, y, -12.5, .86, -.3], ['caixote_metal', -7.7, y, -12.2, .89],
        ['carretel_cabo', -7.0, y, -9.9, .78],
      ]);
      const x = 1.15, z = -6.5, top = y + 2.68;
      cylinder(service, 'mastro-da-biruta', [x, y, z], [x, top, z], .045, frame);
      const pivot = new T.Group();
      pivot.name = 'biruta';
      pivot.userData.kitMotion = 'biruta';
      pivot.position.set(x, top - .1, z);
      service.add(pivot);
      const amber = material(0xe2a463, { side: T.DoubleSide });
      const ivory = material(0xe8e4d0, { side: T.DoubleSide });
      for (let i = 0; i < 5; i++) {
        const r = .23 - i * .026;
        mesh(pivot, new T.CylinderGeometry(r - .026, r, .23, 12, 1, true).rotateZ(-Math.PI / 2),
          i % 2 ? ivory : amber, [.115 + i * .23, 0, 0], 'tecido-da-biruta');
      }
      host.updates.push(t => {
        pivot.rotation.y = .28 + .2 * Math.sin(t * .93);
        pivot.rotation.z = -.09 + .14 * Math.sin(t * 1.8);
      });
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-19, 7.8, -48, 13], [3, 6.75, -43, 12], [29, 9.4, -59, 15],
    ]);
    Object.assign(host.anchors, {
      patio: [0, y, -5.7], hangar: [x0, y, front], pista: [0, y + .035, -32.5],
      biruta: [1.15, y, -6.5],
    });
  }
  AutoShortsSceneKitsV1.register('base-aerea-manha', create);
})();
