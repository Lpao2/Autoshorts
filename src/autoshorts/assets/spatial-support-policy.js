"use strict";
// QA on the ACTUAL spatial relationships at the sampled time. This does not
// change the 3D engine or silently pass unsupported visible objects.
function object3D(value) {
  const obj = value && (value.g || value);
  return obj && obj.isObject3D ? obj : null;
}
function effectivelyVisible(value) {
  const root = object3D(value);
  if (!root) return null; // Invalid refs continue to original spatial audit.
  for (let p = root; p; p = p.parent) if (p.visible === false) return false;
  let hasRenderable = false, anyVisible = false;
  if (typeof root.traverse === 'function') root.traverse(node => {
    if (!(node.isMesh || node.isLine || node.isPoints || node.isSprite)) return;
    hasRenderable = true;
    for (let p = node; p && p !== root; p = p.parent) if (p.visible === false) return;
    anyVisible = true;
  });
  // Some valid proxy objects have no renderable descendants. Their own
  // visibility is the only signal; don't invent a hidden state for them.
  return hasRenderable ? anyVisible : true;
}
function evaluateSpatialSupports(spec, assembly, time, engineAudit) {
  if (!spec || !Array.isArray(spec.supports || [])) {
    return { issues: engineAudit(spec), states: [] }; // Fail closed on bad contracts.
  }
  const active = [], issues = [], states = [];
  for (const support of (spec.supports || [])) {
    if (!support || typeof support !== 'object') {
      active.push(support); // Invalid data must reach engine audit.
      continue;
    }
    const id = support.id ?? null;
    if (assembly && typeof assembly.pendingSupport === 'function' &&
        assembly.pendingSupport(support.object, time)) {
      states.push({id, state: 'pending_installation'});
      continue;
    }
    const objectVisible = effectivelyVisible(support.object);
    const surfaceTarget = support.surface &&
      (support.surface.object || support.surface.g || support.surface);
    const surfaceVisible = effectivelyVisible(surfaceTarget);
    if (objectVisible === null || surfaceVisible === null) {
      states.push({id, state: 'unresolved_reference'});
      active.push(support); // Preserve native contract_error checking.
    } else if (!objectVisible) {
      states.push({id, state: 'inactive_object'});
      // Geometry of an absent object is not yet a meaningful support claim.
    } else if (!surfaceVisible) {
      states.push({id, state: 'visible_object_without_surface'});
      issues.push({kind: 'spatial_support_surface_absent', id,
        detail: 'Visible object depends on an inactive support surface'});
    } else {
      states.push({id, state: 'audited'});
      active.push(support);
    }
  }
  const nativeIssues = engineAudit({...spec, supports: active});
  return {issues: [...issues, ...nativeIssues], states};
}
const SpatialSupportAPI = {object3D, effectivelyVisible, evaluateSpatialSupports};
if (typeof module !== 'undefined' && module.exports) module.exports = SpatialSupportAPI;
if (typeof window !== 'undefined') window.AutoShortsSpatialSupportV1 = SpatialSupportAPI;
