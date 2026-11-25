// Dense check against the real renderer: no synthesis and no upload.
const fs = require('fs'), path = require('path');
const {closingTail}=require('./camera-continuity.js');
const [machine, episode, reportOutput] = process.argv.slice(2);
(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const source = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8');
    const html = source.match(/const PAGINA = `([\s\S]*?)`;/);
    if (!html) throw new Error('Renderer page contract changed');
    await page.setContent(html[1], { waitUntil: 'networkidle' });
    const logo = path.join(machine, 'canal/logo.png');
    if (fs.existsSync(logo)) await page.evaluate(value => { window.LOGO = value; }, 'data:image/png;base64,' + fs.readFileSync(logo).toString('base64'));
    const scripts = [path.join(machine, 'node_modules/three/build/three.min.js'), path.join(machine, 'motor/kit.js')];
    const models = path.join(machine, 'motor/modelos');
    if (fs.existsSync(models)) scripts.push(...fs.readdirSync(models).filter(f => f.endsWith('.js')).sort().map(f => path.join(models, f)));
    scripts.push(...['bichos.js', 'cenarios.js'].map(f => path.join(machine, 'motor', f)));
    const pieces = path.join(machine, 'canal/pecas');
    scripts.push(...fs.readdirSync(pieces).filter(f => f.endsWith('.js')).sort().map(f => path.join(pieces, f)));
    scripts.push(path.join(episode, 'cena.js'));
    for (const script of scripts) if (fs.existsSync(script)) await page.addScriptTag({ path: script });
    await page.addScriptTag({path:path.join(__dirname,'subject-visibility.js')});
    await page.addScriptTag({path:path.join(__dirname,'spatial-support-policy.js')});
    await page.evaluate(() => Promise.all([document.fonts.load('900 80px Montserrat'), document.fonts.load('800 80px Montserrat')]));
    const tl = JSON.parse(fs.readFileSync(path.join(episode, 'timeline.json')));
    await page.evaluate(timeline => { K.init(); K.preparar(timeline); CENA.montar(timeline); }, tl);
    const fractions = [.01, .05, .1, .2, .3, .37, .4, .5, .6, .63, .7, .8, .9, .95, .99];
    const samples = [], acting = [], timelinePlans = [], objectVisibility = [], objectMotion = [], subjectPixels = [];
    for (let i = 0; i < tl.frases.length; i++) {
      const f = tl.frases[i], end = tl.frases[i + 1]?.inicio ?? tl.total;
      const spec = tl.roteiro?.frases?.[i] || {};
      const tail=closingTail(tl,i);
      timelinePlans.push({plan:f.plano,tail,required_actor:spec.personagemObrigatorio===true});
      const motions = new Map(), actorMotions = [], visibleObjects = [], phrasePixelRecords = [];
      for (const fraction of fractions) {
        const time = f.inicio + fraction * (end - f.inicio);
        const observed = await page.evaluate(({t, requireActor, moving, shows,opening,fraction}) => {
          K.quadro(t);
          const m = K.medir(shows), issues = [...(K.direcaoVisualV1?.stats.actorIssues||[])];
          const spatialSupportStates=[];
          if(K.tl?.roteiro?.direcaoVisual?.transitions==='continuous-v1')issues.push(...(K.cameraContinuityV1?.stats.issues||[]));
          const area = b => Math.max(1, (b[2] - b[0]) * (b[3] - b[1]));
          const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / Math.min(area(a), area(b));
          for (const b of m.bonecos) {
            if (!b.visivel) continue;
            const inside = Math.max(0, Math.min(1080, b.tela[2]) - Math.max(0, b.tela[0])) / Math.max(1, b.tela[2] - b.tela[0]);
            if (inside > .5 && (b.atras || b.tela[3] - b.tela[1] > .85 * 1920)) issues.push({kind:'camera',detail:'personagem colado na câmera'});
          }
          if (requireActor && !m.bonecos.some(b => b.visivel && !b.atras &&
              b.tela[2] > 0 && b.tela[0] < 1080 && b.tela[3] > 0 &&
              b.tela[1] < 1920 && b.tela[3] - b.tela[1] >= 80)) {
            issues.push({kind:'missing_story_character',detail:'personagem previsto não está visível'});
          }
          if(opening&&K.tl?.roteiro?.direcaoVisual?.actorFacing==='presentation-v2'){
            const facing=K.atuacaoV1.audienceFacing(window.CENA.atoresNarrativos,K.camera);
            if(facing.length&&!facing.some(f=>f.front_or_three_quarter))issues.push({kind:'audience_facing',detail:'Opening guide faces away from actual camera',actors:facing});
          }
          const spatialPolicy=K.tl?.roteiro?.espacoSeguro;
          if (spatialPolicy && (spatialPolicy.version!==1 || !window.CENA.espaco)) {
            issues.push({kind:'spatial_contract_error',detail:'Declared spatial contract missing or unsupported'});
          }
          if (window.CENA.espaco) {
            if (!K.espacoSeguro) issues.push({kind:'spatial_contract_error',detail:'Spatial extension missing'});
            else {
              try {
                const assembly=K.montagemGuiadaV1?.mount();
                const spatialReview=window.AutoShortsSpatialSupportV1.evaluateSpatialSupports(
                  window.CENA.espaco,assembly,t,contract=>K.espacoSeguro.audit(contract));
                issues.push(...spatialReview.issues);
                spatialSupportStates.push(...spatialReview.states);
                if(spatialPolicy?.required) {
                  const expected=[...Object.values(window.CENA.atoresNarrativos||{}),...(K.bonecos||[]).map(b=>b.g)];
                  issues.push(...K.espacoSeguro.coverage(window.CENA.espaco,expected));
                }
              }catch(e){issues.push({kind:'spatial_contract_error',detail:e.message});}
            }
          }
          const motion = {};
          for (const id of (Array.isArray(moving)?moving:moving?[moving]:[])) {
            const obj = window.CENA.objetosNarrativos?.[id];
            if (!obj?.isObject3D) {
              issues.push({kind:'missing_story_object',detail:id});
            } else {
              const transforms = [];
              obj.traverse(o => transforms.push([o.visible, ...o.position.toArray(),
                ...o.quaternion.toArray(), ...o.scale.toArray()].map(v =>
                  typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
              // A child rigidly attached to a moving shaft has constant LOCAL pose.
              // Measure its world transform too; camera movement is excluded.
              obj.updateWorldMatrix(true,true);
              motion[id] = K.annotationReadabilityV1?.motionSignature(obj) || JSON.stringify({parts:transforms,world:obj.matrixWorld.elements.map(v=>Math.round(v*1e6)/1e6)});
            }
          }
          m.textos.forEach((a, index) => {
            if (a.tipo !== 'seguir' && overlap(a.caixa, [100,1165,980,1315]) > .2) issues.push({kind:'caption_overlap',detail:a.tipo});
            m.textos.slice(index + 1).forEach(b => { if (overlap(a.caixa,b.caixa) > .2) issues.push({kind:'text_overlap',detail:a.tipo+' / '+b.tipo}); });
            if (a.tipo !== 'seguir' && (a.caixa[0] < -1 || a.caixa[2] > 1081 || a.caixa[1] < -1 || a.caixa[3] > 1921)) issues.push({kind:'offscreen_text',detail:a.tipo});
          });
          let actorMotion=null;
          if(K.tl?.roteiro?.direcaoVisual?.acting==='beats'){
            const actors={...(window.CENA.atoresNarrativos||{})};
            (K.bonecos||[]).forEach((b,i)=>{if(!Object.values(actors).some(a=>(a.g||a)===b.g))actors['native_'+i]=b;});
            if(!K.atuacaoV1)issues.push({kind:'acting_contract_error',detail:'Acting extension missing'});
            else actorMotion=K.atuacaoV1.sample(actors,K.camera);
          }
          const assembly=K.montagemGuiadaV1?.mount(),pixelRecords=[];
          // A named story object must resolve either in the actual 3D registry
          // or as an actor/legacy item measured by K.medir().
          for(let index=0;index<shows.length;index++){
            const id=shows[index];
            if(assembly&&!assembly.expected(id,t))continue;
            const obj=window.CENA.objetosNarrativos?.[id];
            const actor=window.CENA.atoresNarrativos?.[id];
            if(!obj?.isObject3D&&!actor&&!m.pecas?.[index]?.achou)
              issues.push({kind:'missing_story_object',detail:id});
          }
          if([.2,.5,.8].some(v=>Math.abs(v-fraction)<1e-6)){
            for(const id of shows){
              if(assembly&&!assembly.expected(id,t))continue;
              const object=window.CENA.objetosNarrativos?.[id];
              if(!object?.isObject3D)continue;
              const pixels=window.AutoShortsSubjectVisibilityV1.measure(THREE,K.renderer,K.scene,K.camera,object);
              pixelRecords.push({id,...pixels});
              if(pixels.passed===false)issues.push({kind:pixels.reason==='unlit'?'story_object_unlit':'story_object_occluded',detail:id,...pixels});
            }
          }
          const expected=shows.map((id,i)=>({id,p:m.pecas[i]})).filter(v=>!assembly||assembly.expected(v.id,t));
          return {issues,motion,actorMotion,pixelRecords,spatialSupportStates,objectsExpected:expected.length>0,assemblyVisibility:!!assembly,
            objectsVisible:expected.length>0&&expected.every(({p})=>p&&p.achou&&p.visivel&&!p.atras&&p.dentro>=.4&&p.ocupa>0)};
        }, {t:time,fraction,opening:i===0&&fraction<=.05,requireActor:spec.personagemObrigatorio === true && fraction >= .2 && fraction <= .8,moving:spec.objetoMovel || null,shows:spec.mostra||[]});
        if(observed.pixelRecords?.length){
          const entry={plan:f.plano,time,objects:observed.pixelRecords};
          subjectPixels.push(entry);phrasePixelRecords.push(entry);
        }
        for(const [id,signature] of Object.entries(observed.motion)){
          if(!motions.has(id))motions.set(id,new Set());
          motions.get(id).add(signature);
        }
        if(observed.objectsExpected && ((fraction>=.2 && fraction<=.8)||(observed.assemblyVisibility&&fraction>=.9)))visibleObjects.push(observed.objectsVisible);
        if (observed.actorMotion !== null) actorMotions.push(observed.actorMotion);
        samples.push({plan:f.plano,time,fraction,issues:observed.issues,spatial_support_states:observed.spatialSupportStates});
      }
      for(const id of (spec.mostra||[])){
        const measurements=phrasePixelRecords.flatMap(row=>row.objects.filter(v=>v.id===id));
        // Do not reject a brief tiny entrance: fail only if the object never
        // becomes measurable at any required sampling point of this phrase.
        if(measurements.length>=2&&measurements.every(v=>v.passed===null))
          samples[samples.length-1].issues.push({kind:'story_object_unmeasurable',detail:id,measurements:measurements.length});
      }
      objectVisibility.push({plan:f.plano,objects:spec.mostra||[],samples:visibleObjects.length,all_visible:visibleObjects.length>0&&visibleObjects.every(Boolean)});
      objectMotion.push({plan:f.plano,targets:Object.fromEntries([...motions].map(([id,values])=>[id,{distinct_transforms:values.size}]))});
      for(const [id,signatures] of motions){
        if(signatures.size<2)samples[samples.length-1].issues.push({kind:'static_story_object',detail:id});
      }
      if(tl.roteiro?.direcaoVisual?.acting==='beats'){
        const evidence=await page.evaluate(values=>K.atuacaoV1.evidence(values),actorMotions);
        acting.push({plan:f.plano,required:spec.personagemObrigatorio===true,...evidence});
        if(spec.personagemObrigatorio===true && !evidence.passed)samples[samples.length-1].issues.push({kind:'static_story_character',detail:'Sem variação corporal mensurável no plano com atuação obrigatória'});
      }
    }
    const continuity=await page.evaluate(()=>K.tl?.roteiro?.direcaoVisual?.transitions==='continuous-v1'?K.cameraContinuityV1?.stats.plan||null:null);
    const transitionChecks=[];
    if(tl.roteiro?.direcaoVisual?.transitions==='continuous-v1'){
      if(!continuity)samples.push({plan:'camera',time:0,issues:[{kind:'camera_transition_contract',detail:'Continuity layer missing'}]});
      else for(const segment of continuity.segments){
        if(segment.mode!=='smooth')continue;
        const values=await page.evaluate(s=>{
          const out=[];
          const roots=window.CENA.cameraObstacles||((window.CENA.espaco?.pairs||[]).map(p=>p.b));
          for(const t of [s.start,s.at-1/240,s.at,s.at+1/240,s.end]){
            K.quadro(t);const hits=[];
            if(!Array.isArray(roots))throw Error('cameraObstacles must be an array');
            for(const value of new Set(roots)){
              const g=value?.g||value;if(!g?.isObject3D)throw Error('Camera obstacle must be an actual Object3D');
              g.traverse(o=>{
                if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;
                const b=K.espacoSeguro.obb(o),delta=K.camera.position.clone().sub(b.center);
                if(b.axes.every((axis,i)=>Math.abs(delta.dot(axis))<b.half[i]+.02))hits.push(o.name||'unnamed solid');
              });
            }
            out.push({time:t,pose:K.cameraContinuityV1.pose(K.camera),hits:hits.slice(0,5)});
          }
          return out;
        },segment);
        const delta=await page.evaluate(([a,b,s])=>{
          const pos=new THREE.Vector3(...a.position).distanceTo(new THREE.Vector3(...b.position));
          const full=new THREE.Vector3(...s.from.position).distanceTo(new THREE.Vector3(...s.to.position));
          const angle=new THREE.Quaternion(...a.quaternion).angleTo(new THREE.Quaternion(...b.quaternion));
          const fullAngle=new THREE.Quaternion(...s.from.quaternion).angleTo(new THREE.Quaternion(...s.to.quaternion));
          return {position_delta:pos,angle_delta:angle,passed:pos<=Math.max(.02,full*.025)&&angle<=Math.max(.007,fullAngle*.025)&&Math.abs(a.fov-b.fov)<=Math.max(.05,Math.abs(s.from.fov-s.to.fov)*.025)};
        },[values[1].pose,values[3].pose,segment]);
        transitionChecks.push({at:segment.at,...delta});
        if(!delta.passed)samples.push({plan:'camera_boundary',time:segment.at,issues:[{kind:'unjustified_camera_jump',...delta}]});
        for(const v of values)if(v.hits.length)samples.push({plan:'camera_path',time:v.time,issues:[{kind:'camera_inside_obstacle',objects:v.hits}]});
      }
    }
    // Legacy demos may omit a closing; final production QA always requires it.
    const closingCard=await page.evaluate(()=>{
      const spec=K.tl?.roteiro?.encerramentoAutoShorts;
      if(!spec)return {required:false,passed:false};
      const f=K.tl.frases.find(f=>f.plano===spec.plano&&f.texto);
      const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
      const marker=norm(spec.texto.split(/\s+/)[0]);
      const cue=f?.palavras?.filter(w=>norm(w.texto)===marker).at(-1);
      if(!cue)return {required:true,passed:false,reason:'missing_spoken_cue'};
      const time=cue.inicio+Math.min(1.2,(f.fim-cue.inicio)*.5);
      K.quadro(time);
      const card=Array.from(K.palco.querySelectorAll('.seguir')).at(-1);
      if(!card)return {required:true,passed:false,reason:'missing_card'};
      const r=card.getBoundingClientRect();let visible=true;
      for(let e=card;e;e=e.parentElement){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||Number(c.opacity)<.05)visible=false;}
      return {required:true,passed:visible&&r.width>20&&r.height>20&&r.left>=-1&&r.top>=-1&&r.right<=1081&&r.bottom<=1921,time,handle:K.tl.roteiro.arroba};
    });
    if(closingCard.required&&!closingCard.passed)samples.push({plan:'closing',issues:[{kind:'missing_follow_card',...closingCard}]});
    // Revisit an earlier frame to verify random-access determinism of the repair.
    const at = tl.frases[Math.min(6, tl.frases.length-1)].inicio + .5;
    const first = await page.evaluate(t => { K.quadro(t); return K.medir([]); }, at);
    await page.evaluate(t => K.quadro(t), tl.total-.1);
    const again = await page.evaluate(t => { K.quadro(t); return K.medir([]); }, at);
    const differences = [];
    function compare(a,b,key='') {
      if(typeof a==='number' && typeof b==='number') {
        if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)>1e-6) differences.push({key,before:a,after:b});
      } else if(a && b && typeof a==='object' && typeof b==='object') {
        const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
        keys.forEach(k=>compare(a[k],b[k],key+'.'+k));
      } else if(a!==b) differences.push({key,before:a,after:b});
    }
    compare(first,again);
    const deterministic = differences.length===0;
    const boundedCameraDrift = !deterministic && differences.every(d => /^\.cam\.pos\.[012]$/.test(d.key) && Math.abs(d.before-d.after)<=0.005);
    const assembly=await page.evaluate(()=>{
      if(!K.tl.roteiro.montagemGuiada)return {required:false,passed:true};
      try{return K.montagemGuiadaV1.audit(K,K.montagemGuiadaV1.mount());}
      catch(e){return {required:true,passed:false,issues:[{kind:'assembly_contract',detail:e.message}]};}
    });
    if(!assembly.passed)samples.push({plan:'assembly',issues:assembly.issues});
    const assemblyInstallationVisibility=[];
    if(assembly.required&&assembly.passed){
      const parts=await page.evaluate(()=>K.montagemGuiadaV1.mount().rows.map(r=>({id:r.id,object_id:r.object_id,start:r.start,end:r.end})));
      for(const part of parts){
        const observed=[];
        for(const fraction of [.35,.7,.95]){
          const time=part.start+(part.end-part.start)*fraction;
          const measurement=await page.evaluate(({time,objectId})=>{
            K.quadro(time);
            const object=window.CENA.objetosNarrativos?.[objectId];
            if(!object?.isObject3D)return {passed:false,reason:'missing_story_object'};
            return window.AutoShortsSubjectVisibilityV1.measure(THREE,K.renderer,K.scene,K.camera,object);
          },{time,objectId:part.object_id});
          observed.push({time,fraction,...measurement});
        }
        const passed=observed.some(v=>v.passed===true);
        assemblyInstallationVisibility.push({part:part.id,object_id:part.object_id,passed,samples:observed});
        if(!passed)samples.push({plan:'assembly_visibility',part:part.id,issues:[{
          kind:'assembly_installation_not_demonstrated',detail:part.id,object_id:part.object_id,samples:observed
        }]});
      }
    }
    const failures = samples.filter(s => s.issues.length);
    const stats = await page.evaluate(() => K.layoutSeguro?.stats ?? null);
    const cameraEditing=await page.evaluate(()=>K.tl?.roteiro?.direcaoVisual?.transitions==='continuous-v1'?K.cameraContinuityV1?.stats.plan?.effective_editing||null:window.CENA.cameraEditing||null);
    const adjustments=await page.evaluate(()=>K.atuacaoV1?.stats.contractAdjustments||[]);
    const report = {schema_version:1,subject_pixels:subjectPixels,assembly_installation_visibility:assemblyInstallationVisibility,assembly,camera_editing:cameraEditing,camera_continuity:continuity,transition_checks:transitionChecks,timeline_plans:timelinePlans,acting,closing_card:closingCard,object_motion:objectMotion,object_visibility:objectVisibility,contract_adjustments:adjustments,passed:!failures.length&&!errors.length&&(deterministic||boundedCameraDrift),frames:samples.length,failures,errors,deterministic,bounded_camera_drift:boundedCameraDrift,warnings:boundedCameraDrift?['CAMERA_DRIFT_UNDER_5MM']:[],determinism_differences:differences.slice(0,30),layout_stats:stats};
    const out = reportOutput||path.join(episode,'testes/visual-dense.json'), tmp=out+'.part';
    fs.writeFileSync(tmp,JSON.stringify(report,null,2)); fs.renameSync(tmp,out);
    console.log(JSON.stringify({passed:report.passed,frames:report.frames,failures:failures.length,deterministic}));
    if (!report.passed) process.exitCode=2;
  } finally { await browser.close(); }
})().catch(error => { console.error(error.stack); process.exitCode=1; });
