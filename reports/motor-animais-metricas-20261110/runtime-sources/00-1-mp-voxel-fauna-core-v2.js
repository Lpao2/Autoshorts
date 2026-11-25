/* Máquina Preguiça 3D — núcleo voxel original V2. Three.js 0.160.0.
   Geometria angular, sem dependências ou recursos externos. */
(function (W) {
  'use strict';
  const THREE = W.THREE;
  const K = W.K = W.K || {};
  if (!THREE) throw new Error('[MPVoxelFaunaCoreV2] window.THREE é obrigatório (r160).');
  if (K.MPVoxelFaunaCoreV2) throw new Error('Namespace K.MPVoxelFaunaCoreV2 já ocupado.');
  const shared = { users: 0, geometries: null, materials: new Map() };
  const n = x => Number.isFinite(Number(x)) ? Number(x) : 0;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function geometryFor(kind) {
    if (!shared.geometries) {
      // Geometria-base compartilhada por TODAS as instâncias. Nunca criar por quadro.
      const box = new THREE.BoxGeometry(1, 1, 1);
      const shape = (positions, indices) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
      };
      // Prisma triangular com o ápice no topo (+Y), sem faces arredondadas.
      const wedge = shape([
         -.5,-.5,-.5,  .5,-.5,-.5,  0,.5,-.5,
         -.5,-.5, .5,  .5,-.5, .5,  0,.5, .5
      ], [0,2,1, 3,4,5, 0,1,4,0,4,3, 1,2,5,1,5,4, 2,0,3,2,3,5]);
      // Pirâmide quadrada, para chifres, dentes, garras, pontas.
      const pyramid = shape([
         -.5,-.5,-.5, .5,-.5,-.5, .5,-.5,.5, -.5,-.5,.5, 0,.5,0
      ], [0,2,1,0,3,2, 0,1,4, 1,2,4, 2,3,4, 3,0,4]);
      shared.geometries = { box, wedge, pyramid };
    }
    if (!shared.geometries[kind]) throw new Error('Forma desconhecida: '+kind);
    return shared.geometries[kind];
  }
  function materialFor(color) {
    if (!shared.materials.has(color)) {
      shared.materials.set(color,new THREE.MeshStandardMaterial({color,roughness:0.96,metalness:0,flatShading:true}));
    }
    return shared.materials.get(color);
  }
  function release() {
    shared.users -= 1;
    if (shared.users === 0) {
      Object.keys(shared.geometries || {}).forEach(k => shared.geometries[k].dispose());
      shared.materials.forEach(m => m.dispose());
      shared.geometries = null;
      shared.materials.clear();
    }
  }
  function tuple(a) { return a || [0,0,0]; }
  function setTriple(obj, arr) { obj.set(n(arr[0]),n(arr[1]),n(arr[2])); }
  function make(spec) {
    if (!spec || !spec.id || !Array.isArray(spec.nodes)) throw new Error('Especificação incompleta.');
    shared.users += 1;
    let disposed = false;
    const root = new THREE.Group();
    root.name = spec.id + ':' + spec.nome;
    const nodes = {raiz: root};
    const base = {};
    const anchors = Object.create(null);
    let current = {acao:'neutro',tempo:0};
    try {
      for (const nd of spec.nodes) {
        if (!nodes[nd.parent || 'raiz']) throw new Error('Pai ausente: '+nd.parent);
        if (nodes[nd.id]) throw new Error('Nó duplicado: '+nd.id);
        const g = new THREE.Group();
        g.name = nd.id;
        setTriple(g.position, tuple(nd.p));
        setTriple(g.rotation, tuple(nd.r));
        nodes[nd.parent || 'raiz'].add(g);
        nodes[nd.id] = g;
        base[nd.id] = {p:tuple(nd.p).slice(),r:tuple(nd.r).slice()};
        for (const part of nd.parts || []) {
          const geo = geometryFor(part.k || 'box');
          const mat = materialFor(spec.paleta[part.m]);
          if (!mat) throw new Error('Material ausente: '+part.m);
          const mesh = new THREE.Mesh(geo,mat);
          mesh.name = (nd.id + '/' + (part.name || part.m));
          setTriple(mesh.position,tuple(part.p));
          setTriple(mesh.rotation,tuple(part.r));
          setTriple(mesh.scale,part.s || [1,1,1]);
          mesh.castShadow = true; mesh.receiveShadow = true;
          g.add(mesh);
        }
      }
      for (const [key, anchor] of Object.entries(spec.ancoras || {})) {
        if (!nodes[anchor.node]) throw new Error('Âncora sem nó: '+key+' -> '+anchor.node);
        anchors[key] = {node:anchor.node,p:anchor.p.slice()};
      }
    } catch(e) { release(); throw e; }
    function active() { if (disposed) throw new Error(spec.id+' já descartado'); }
    function restore() {
      active();
      // Nunca apagar a posição/orientação mundial definida externamente na cena.
      for (const [key,t] of Object.entries(base)) {
        setTriple(nodes[key].position,t.p);
        setTriple(nodes[key].rotation,t.r);
      }
      current = {acao:'neutro',tempo:0};
      return controller;
    }
    // Absoluto: cada atuação parte rigorosamente da pose canônica.
    function animate(action,seconds,opt={}) {
      active();
      if (!spec.acoes.includes(action)) throw new Error('Ação não suportada por '+spec.id+': '+action);
      if (!Number.isFinite(seconds) || seconds<0) throw new Error('Tempo absoluto inválido');
      restore();
      const intensity = clamp(opt.intensidade === undefined ? 1 : n(opt.intensidade),0,1);
      const s = Math.sin, P = Math.PI, t=seconds;
      function rot(j,axis,v) { if (nodes[j]) nodes[j].rotation[axis] += v*intensity; }
      function shift(j,axis,v) { if (nodes[j]) nodes[j].position[axis] += v*intensity; }
      const pulse = (speed=2) => s(t*speed*P);
      if (action==='respirar') {
        rot('cabeca','x',0.025*pulse(.42));
        rot('cauda1','y',0.035*pulse(.42));
      }
      if (action==='observar' || action==='farejar' || action==='vigiar') {
        rot('cabeca','y',0.30*pulse(.33));
        rot('cabeca','x',0.08*pulse(.5));
      }
      if (action==='rugir' || action==='rosnar' || action==='abrir_boca') {
        rot('mandibula','x',0.32*(.5+.5*s(t*5.3)));
        rot('cabeca','x',-0.07);
      }
      if (action==='golpear_cauda' || action==='balancar_cauda') {
        ['cauda1','cauda2','cauda3','cauda4','cauda5'].forEach((j,i)=>rot(j,'y',(0.11+i*.02)*s(t*3.8-i*.55)));
      }
      if (action==='trombetear') {
        rot('cabeca','x',-.065); rot('tromba1','x',-.22-.10*pulse(.65));
        rot('tromba2','x',-.18-.12*pulse(.65));
        rot('tromba3','x',-.25-.10*pulse(.65));
        rot('orelhaE','z',-.17*(.5+.5*pulse(.85)));
        rot('orelhaD','z',.17*(.5+.5*pulse(.85)));
      }
      if (action==='abanar_orelhas') {
        rot('orelhaE','z',-.16*pulse(1.2));
        rot('orelhaD','z',.16*pulse(1.2));
      }
      if (action==='alcancar_folhas') {
        rot('pescoco1','x',-.09+.04*pulse(.4));
        rot('pescoco2','x',-.10+.03*pulse(.4));
        rot('cabeca','x',-.12+.06*pulse(.4));
      }
      if (action==='olhar_lados') {
        rot('cabeca','y',.31*pulse(.35));
        rot('pescoco2','y',.07*pulse(.35));
      }
      if (action==='coçar' || action==='acenar') {
        rot('bracoD','x',-.4+.25*pulse(1.3));
        rot('antebracoD','x',-.3+.18*pulse(1.3));
        rot('cabeca','y',.08*pulse(.7));
      }
      if (action==='pendurar_cauda') {
        rot('cauda1','x',-.15);
        rot('cauda2','x',.24+.15*pulse(.4));
        rot('cauda3','x',.25+.13*pulse(.4));
        rot('cauda4','x',-.18+.14*pulse(.4));
        rot('cauda5','x',-.14);
      }
      if (action==='espreitar') {
        rot('cabeca','x',.06);
        ['cauda1','cauda2','cauda3'].forEach((j,i)=>rot(j,'y',.055*s(t*2.2-i*.38)));
      }
      if (action==='agachar') {
        // Compressão pequena, sem atravessar solo: desloca tronco APENAS na cena ilustrativa.
        // Manter as quatro extremidades apoiadas: não mover o root.
        rot('cabeca','x',.09);
        rot('cauda1','x',-.09);
      }
      if (action==='estalar_mandibula') {
        const open = Math.max(0,s(t*4.2));
        rot('mandibula','x',.42*open);
        rot('cabeca','x',.02);
      }
      if (action==='nadar') {
        ['cauda1','cauda2','cauda3','cauda4'].forEach((j,i)=>rot(j,'y',(.09+i*.045)*s(t*3.5-i*.65)));
        rot('pataFE','z',.18); rot('pataFD','z',-.18);
        rot('pataTE','z',.16); rot('pataTD','z',-.16);
        rot('pataFE','x',.10*pulse(.8)); rot('pataFD','x',-.10*pulse(.8));
        rot('pataTE','x',-.08*pulse(.8)); rot('pataTD','x',.08*pulse(.8));
        // Para nadar: posicionar o ator no meio aquático; sem contato de solo/propulsão simulada.
      }
      current = {acao:action,tempo:seconds};
      return controller;
    }
    function look(target,progress=1) {
      active();
      if (!nodes.cabeca) return controller;
      if (target === null || target === undefined || !Number.isFinite(Number(target.x)) || !Number.isFinite(Number(target.z))) {
        throw new Error('Alvo deve ter coordenadas mundiais x,z válidas.');
      }
      root.updateMatrixWorld(true);
      const head = nodes.cabeca;
      const parent = head.parent;
      const origin = head.localToWorld(new THREE.Vector3(0,0,0));
      const parentOrigin = parent.localToWorld(new THREE.Vector3(0,0,0));
      const fwd = parent.localToWorld(new THREE.Vector3(0,0,1));
      const right = parent.localToWorld(new THREE.Vector3(1,0,0));
      const dx = n(target.x)-origin.x, dz=n(target.z)-origin.z;
      const fx = fwd.x-parentOrigin.x, fz = fwd.z-parentOrigin.z;
      const rx = right.x-parentOrigin.x, rz = right.z-parentOrigin.z;
      const max = spec.limites?.cabecaYaw ?? .4;
      const theta = clamp(Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz)*clamp(progress,0,1),-max,max);
      if (nodes.cabeca) nodes.cabeca.rotation.y = base.cabeca?.r?.[1] + theta;
      return controller;
    }
    function worldAnchors() {
      active();
      root.updateMatrixWorld(true);
      const out = {};
      for (const [name,a] of Object.entries(anchors)) {
        const v = new THREE.Vector3(...a.p);
        nodes[a.node].localToWorld(v);
        out[name] = {x:v.x,y:v.y,z:v.z};
      }
      return out;
    }
    function status() {
      active();
      const joints = {};
      for (const [id,g] of Object.entries(nodes)) {
        if (id !== 'raiz') joints[id] = [g.rotation.x,g.rotation.y,g.rotation.z];
      }
      return {id:spec.id,nome:spec.nome,acao:current.acao,tempo:current.tempo,
        habitat:spec.habitat,juntas:joints,apoios:spec.apoios.slice()};
    }
    function dispose() {
      if (disposed) return;
      if (root.parent) root.parent.remove(root);
      disposed = true;
      release();
    }
    const controller = {
      g:root,juntas:nodes,ancoras:anchors,dimensoes:Object.freeze({...spec.dimensoes}),
      limites:Object.freeze({...spec.limites}),
      capacidades:Object.freeze([...spec.acoes]),habitat:spec.habitat,apoios:Object.freeze([...spec.apoios]),
      atuar:animate,olharPara:look,restaurarPose:restore,ancorasMundo:worldAnchors,estado:status,descartar:dispose
    };
    return controller;
  }
  K.MPVoxelFaunaCoreV2 = Object.freeze({version:'2.0.0',criar:make});
})(window);
