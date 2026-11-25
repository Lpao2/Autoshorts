/* Separate overlapping flat faces through depth bias at draw time. */
;(function () {
  'use strict';
  const tolerance = .001;
  const mount = CENA.montar;
  let restoreDraw = [];

  function basis(matrix, localAxis) {
    const direction = matrix.slice(localAxis * 4, localAxis * 4 + 3);
    const length = Math.hypot(...direction);
    const axis = direction.findIndex(value => length > 0 && Math.abs(value) >= length * .999999);
    return axis < 0 ? null : {axis, sign: Math.sign(direction[axis])};
  }

  function flatFaces(mesh, order) {
    const geometry = mesh.geometry;
    const plane = geometry.type === 'PlaneGeometry';
    if (!plane && geometry.type !== 'BoxGeometry') return [];
    const alignment = [0, 1, 2].map(axis => basis(mesh.matrixWorld.elements, axis));
    if (alignment.some(axis => !axis)) return [];
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const bounds = geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    const min = bounds.min.toArray(), max = bounds.max.toArray();
    const [x, y, z] = bounds.getSize(new THREE.Vector3()).toArray();
    const size = x * y + x * z + y * z;
    const owner = {mesh, order, size};
    const faces = [];
    for (const localAxis of plane ? [2] : [0, 1, 2]) {
      const {axis, sign} = alignment[localAxis];
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      if ((max[u] - min[u]) * (max[v] - min[v]) < .0001) continue;
      for (const direction of [1, -1]) {
        const index = plane ? 0 : localAxis * 2 + Number(direction < 0);
        const material = Array.isArray(mesh.material) ? mesh.material[index] : mesh.material;
        if (!material?.visible || !material.depthTest || !material.depthWrite || material.transparent
            || material.opacity < .99 || material.polygonOffset || !material.color?.isColor) continue;
        if (plane && ((direction < 0 && material.side === THREE.FrontSide)
           || (direction > 0 && material.side === THREE.BackSide))) continue;
        const normal = direction * sign;
        faces.push({owner, axis, normal, height: normal > 0 ? max[axis] : min[axis],
          u0: min[u], u1: max[u], v0: min[v], v1: max[v], material});
      }
    }
    return faces;
  }

  function sameAppearance(a, b) {
    return a === b || (!a.map && !b.map && a.type === b.type && a.color.equals(b.color)
      && a.roughness === b.roughness && a.metalness === b.metalness
      && (a.emissive ? Boolean(b.emissive && a.emissive.equals(b.emissive)) : !b.emissive)
      && a.onBeforeCompile === b.onBeforeCompile);
  }

  function drawInFront(mesh, rank) {
    const before = mesh.onBeforeRender, after = mesh.onAfterRender, stack = [];
    mesh.onBeforeRender = function (...args) {
      before.apply(this, args);
      const material = args[4];
      stack.push([material.polygonOffset, material.polygonOffsetFactor, material.polygonOffsetUnits]);
      material.polygonOffset = true;
      material.polygonOffsetFactor -= rank * .5;
      material.polygonOffsetUnits -= rank * 2;
    };
    mesh.onAfterRender = function (...args) {
      const material = args[4];
      [material.polygonOffset, material.polygonOffsetFactor, material.polygonOffsetUnits] = stack.pop();
      after.apply(this, args);
    };
    return () => { mesh.onBeforeRender = before; mesh.onAfterRender = after; };
  }

  CENA.montar = function (...args) {
    for (const restore of restoreDraw) restore();
    restoreDraw = [];
    const result = mount.apply(this, args);
    K.scene.updateMatrixWorld(true);
    const faces = [];
    let order = 0;
    K.scene.traverseVisible(mesh => {
      if (mesh.isMesh && !mesh.isInstancedMesh && !mesh.isSkinnedMesh) {
        faces.push(...flatFaces(mesh, order++));
      }
    });
    faces.sort((a, b) => a.axis - b.axis || a.normal - b.normal || a.height - b.height);
    const behind = new Map();
    const overlaps = [];
    const priority = (a, b) => b.size - a.size || a.order - b.order;
    for (let i = 0; i < faces.length; i++) {
      const a = faces[i];
      for (let j = i + 1; j < faces.length; j++) {
        const b = faces[j];
        if (a.axis !== b.axis || a.normal !== b.normal || b.height - a.height > tolerance) break;
        if (a.owner === b.owner || sameAppearance(a.material, b.material)
            || Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) < .002
            || Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0) < .002) continue;
        const [back, front] = priority(a.owner, b.owner) <= 0 ? [a.owner, b.owner] : [b.owner, a.owner];
        if (!behind.has(front)) behind.set(front, new Set());
        behind.get(front).add(back);
        if (overlaps.length < 40) overlaps.push([back.mesh.name, front.mesh.name]);
      }
    }
    const ranks = new Map();
    for (const front of [...behind.keys()].sort(priority)) {
      const rank = 1 + Math.max(...[...behind.get(front)].map(back => ranks.get(back) ?? 0));
      ranks.set(front, rank);
      restoreDraw.push(drawInFront(front.mesh, rank));
    }
    window.AUTOSHORTS_SURFACE_DEPTH = {adjusted: ranks.size, overlaps};
    return result;
  };
})();
