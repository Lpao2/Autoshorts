// Sample the real staged asset at a few fixed times before requesting a script.
const fs = require('node:fs');
const vm = require('node:vm');
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const quiet = {warn() {}, log() {}, error() {}};
const ctx = vm.createContext({console: quiet, input});
ctx.window = ctx;
vm.runInContext(input.three, ctx, {timeout: 5000});
vm.runInContext('window.K = {scene: new THREE.Scene()}', ctx);
vm.runInContext(input.bundle, ctx, {timeout: 5000});

const evidence = vm.runInContext(`(() => {
 const {namespace, spec, targets} = input;
 const model = K[namespace.replace(/^K\\./, '')].criar();
 const assert = (condition, message) => { if (!condition) throw new Error(message); };
 const part = id => {
   const keys = targets[id];
   assert(Array.isArray(keys), 'Missing admitted binding: ' + id);
   const value = keys.reduce((node, key) => node?.[key], model);
   return value?.g || value;
 };
 const meshes = id => {
   const group = part(id), result = [];
   assert(group?.isObject3D, 'Missing model part: ' + id);
   group.updateWorldMatrix(true, true);
   for (let parent = group.parent; parent; parent = parent.parent) if (!parent.visible) return result;
   group.traverseVisible(node => { if (node.isMesh && node.material?.opacity > 0) result.push(node); });
   return result;
 };
 const assembled = new Set(spec.initial_parts ?? []);
 const samples = spec.states.map((controls, index) => {
   const state = model.atualizar(1, controls);
   assert(state?.tipo === spec.factory.tipo, 'The factory loaded a different variant');
   if (spec.assembly_version === 2) {
     const step = spec.steps[index];
     for (const id of step.add ?? []) {
       assert(!assembled.has(id), 'Assembly adds an existing part: ' + id);
       assembled.add(id);
     }
     for (const id of assembled) assert((model.partes ?? model.pecas)[id]?.isGroup, 'Missing assembly part: ' + id);
     for (const [id, group] of Object.entries(model.partes ?? model.pecas)) group.visible &&= assembled.has(id);
   }
   const parts = meshes(spec.steps?.[index]?.target ?? spec.target);
   const bounds = new THREE.Box3();
   for (const mesh of parts) {
     mesh.geometry.computeBoundingBox();
     bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
   }
   assert(!bounds.isEmpty() && [...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite),
          'The proof target has no visible geometry');
   return {state, parts, bounds: bounds.getSize(new THREE.Vector3()).toArray(),
           shadowMeshes: spec.check === 'shading' ? meshes('sombra0_0').length : 0,
           keyCylinder: spec.check === 'key_cylinder' ? {
             rotation: part('miolo').rotation.x,
             keyPosition: part('chave').position.x,
             pinHeight: part('pinos').children[0].position.y,
           } : null};
 });
 const [a, b] = samples;
 let measured;
 switch (spec.check) {
   case 'spectrum': {
     const colors = new Set(a.parts.map(mesh => mesh.material.color.getHex()));
     const optic = meshes('elemento');
     const exits = a.state.raios.map(ray => ray.points.at(-1));
     const verticalSpread = Math.max(...exits.map(exit => exit[1])) - Math.min(...exits.map(exit => exit[1]));
     assert(optic.some(mesh => mesh.geometry.type === 'ExtrudeGeometry')
            && a.state.espectro.every(ray => ray.saida?.[0] > 0)
            && a.state.raios.length >= 5 && colors.size >= 5 && verticalSpread > .12,
            'No triangular prism with a separated visible spectrum');
     measured = {wavelengths: a.state.raios.length, visibleColors: colors.size, exitSpread: verticalSpread};
     break;
   }
   case 'convergence':
     assert(a.state.imagem?.tipo === 'real' && a.state.raios.length >= 2,
            'Converging rays did not form a real image');
     measured = {rays: a.state.raios.length, image: a.state.imagem.tipo};
     break;
   case 'shading':
     assert(a.shadowMeshes === 0 && b.shadowMeshes > 0
            && Number.isFinite(a.state.potencia) && b.state.potencia < a.state.potencia,
            'No visible shadow with a simulated power drop');
     measured = {powerBefore: a.state.potencia, powerAfter: b.state.potencia};
     break;
   case 'gears':
     assert(a.state.rpmPedal === b.state.rpmPedal && a.state.angRoda < b.state.angRoda
            && a.state.torqueRodaNm > b.state.torqueRodaNm
            && meshes('corrente').length > 0 && meshes('roda_traseira').length > 0,
            'The same pedal cadence did not change rear-wheel motion and torque');
     measured = {rearWheelTurns: samples.map(sample => sample.state.angRoda / (2 * Math.PI)),
                 pedalRPM: a.state.rpmPedal};
     break;
   case 'split_heat_flow': {
     const indoor = part('ar_interno');
     const outdoor = part('ar_externo');
     const tubes = model.partes.linhas;
     const coolant = model.partes.refrigerante;
     const flows = [indoor, outdoor, coolant];
     assert(tubes?.children.length >= 4 && flows.every(group => group?.children.length),
            'Both air streams and a connected coolant circuit are required');
     const motion = [1, 1.5].map(time => {
       const state = model.atualizar(time, spec.states[0]);
       assert(state.compressorAtivo && state.calorEvaporadorW > 0
              && state.calorCondensadorW > state.calorEvaporadorW,
              'The split is not moving heat outdoors');
       assert(spec.beats.every(beat => meshes(beat.target).length > 0),
              'A proof shot is missing visible geometry');
       assert(flows.every(group => group.children[0].visible), 'A flow is hidden');
       return flows.map(group => group.children[0].getWorldPosition(new THREE.Vector3()));
     });
     assert(motion[0].every((point, i) => point.distanceTo(motion[1][i]) > .02),
            'Air arrows or coolant markers did not move');
     measured = {
       indoorArrows: indoor.children.length, outdoorArrows: outdoor.children.length,
       connectingTubes: tubes.children.length, movingCoolantMarkers: coolant.children.length,
     };
     break;
   }
   case 'key_cylinder': {
     const [free, blocked, aligned, turned] = samples;
     const known = [...spec.initial_parts, ...spec.steps.flatMap(step => step.add ?? [])];
     assert(new Set(known).size === known.length
            && Object.keys(model.partes).every(id => known.includes(id))
            && known.every(id => model.partes[id]?.isGroup),
            'Construction does not cover the real cylinder parts');
     assert(free.keyCylinder.rotation > .2
            && !blocked.state.liberado && blocked.keyCylinder.rotation === 0
            && aligned.state.liberado && aligned.keyCylinder.rotation === 0
            && aligned.keyCylinder.keyPosition - blocked.keyCylinder.keyPosition > 1
            && aligned.keyCylinder.pinHeight > blocked.keyCylinder.pinHeight
            && turned.keyCylinder.rotation > free.keyCylinder.rotation,
            'Cylinder did not show the lock, key alignment and released rotation');
     measured = {stages: spec.steps.map(step => step.id),
                 blockedAngle: blocked.keyCylinder.rotation,
                 releasedAngle: turned.keyCylinder.rotation,
                 keyTravel: aligned.keyCylinder.keyPosition - blocked.keyCylinder.keyPosition};
     break;
   }
   case 'disc_brake_assembly': {
     const final = spec.steps.at(-1), lead = final.lead;
     const ready = model.atualizar(0, spec.states.at(-2));
     const padGap = () => part('pastilhaFrontal').position.z - part('pastilhaTraseira').position.z;
     const gapBefore = padGap();
     const spinning = model.atualizar(.8, lead.controls);
     const controls = {...spec.states.at(-1), [lead.phase_control]: spinning[lead.phase_state]};
     const onset = model.atualizar(0, controls);
     const gapAfter = padGap();
     assert(final.clock === 'cue' && !ready.contato && !spinning.contato && onset.contato
            && spinning.theta > ready.theta && onset.rpm === spinning.rpm && onset.rpm > 0
            && onset.theta === spinning.theta && gapAfter < gapBefore,
            'Pad contact does not start from the assembled pose');
     const middle = model.atualizar(onset.tempoParada / 2, controls);
     const stopped = model.atualizar(onset.tempoParada + .1, controls);
     assert(samples[0].state.theta > spec.initial_controls.fase && !samples[1].state.contato
            && middle.rpm > 0 && middle.rpm < onset.rpm && stopped.rpm === 0
            && stopped.theta > middle.theta && stopped.energiaDissipada > 0,
            'The disc did not turn freely and slow to rest after contact');
     measured = {stages: spec.steps.map(step => step.id),
                 rotorRPM: [onset.rpm, middle.rpm, stopped.rpm], padGapBefore: gapBefore,
                 padGapAfter: gapAfter, stoppingTime: onset.tempoParada};
     break;
   }
   default:
     throw new Error('Unknown demonstration check');
 }
 return {verified: true, variant: a.state.tipo, target: spec.target, measured,
         sampleBounds: samples.map(sample => sample.bounds)};
})()`, ctx, {timeout: 8000});
process.stdout.write(JSON.stringify(evidence));
