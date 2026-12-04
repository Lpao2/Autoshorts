/* Apply library cover and local review options to the native render page. */
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');

function preparePage(page, episode, coverContract, reviewScene) {
 if (coverContract?.addon || reviewScene) {
  const addScript = page.addScriptTag.bind(page);
  const source = path.join(episode, 'cena.js');
  page.addScriptTag = async function(options) {
   if (options.path !== source) return addScript(options);
   const tag = await addScript(reviewScene ? {content: reviewScene} : options);
   if (coverContract?.addon) await addScript({content: coverContract.addon});
   return tag;
  };
 }
 if (!coverContract) return;
 const capture = page.screenshot.bind(page);
 const cover = path.join(episode, 'capa.png');
 page.screenshot = async function(options) {
  if (options?.path !== cover) return capture(options);
  const result = await page.evaluate(async () => {
   const poster = document.querySelector('#palco .question-poster');
   const logo = poster?.querySelector('.cover-brand img');
   if (logo) await logo.decode();
   return {
    layout: poster?.dataset.layout,
    headline: Boolean(poster?.querySelector('.cover-heading')),
    brand: Boolean(logo?.naturalWidth),
    portrait: Boolean(poster?.querySelector('.cover-cast')),
   };
  });
  if (!['single', 'comparison'].includes(result.layout) || !result.headline || !result.brand) {
   throw Error('A capa com pergunta não foi montada no quadro');
  }
  const image = await capture(options);
  console.log('Capa com pergunta:', JSON.stringify({version: coverContract.version, ...result}));
  return image;
 };
}

// Every detail/whole shot: how much of its target the camera really sees, at two moments of the shot. Objects in
// front count, covers faded by the x-ray do not. A target hidden at both moments becomes a preview warning in
// Python (library_target_visibility), so the episode waits for a person. Never blocks the rest of the review.
async function measureTargets(page, config, episode) {
 const filename = path.join(episode, 'testes', 'library-target-visibility.json');
 let report;
 try {
  if (!await page.evaluate(() => Boolean(window.AutoShortsSubjectVisibilityV1))) {
   await page.addScriptTag({path: path.join(__dirname, 'subject-visibility.js')});
  }
  const targets = await page.evaluate(({shots}) => {
   const out = [];
   for (const [i, shot] of shots.entries()) {
    if (!['detalhe', 'conjunto'].includes(shot.camera)) continue;
    const target = CENA.objetosNarrativos?.[shot.target], phrase = K.tl.frases[i];
    if (!target?.isObject3D || !phrase) continue;
    const end = K.tl.frases[i + 1]?.inicio ?? K.tl.total;
    let best = null;
    for (const f of [.45, .8]) {
     K.quadro(phrase.inicio + (end - phrase.inicio) * f);
     const m = window.AutoShortsSubjectVisibilityV1.measure(THREE, K.renderer, K.scene, K.camera, target);
     if (!best || m.visible_fraction > best.visible_fraction) best = m;
    }
    out.push({shot: shot.id, target: shot.target, camera: shot.camera,
     visible_fraction: +best.visible_fraction.toFixed(3), reason: best.reason});
   }
   return out;
  }, config);
  const hidden = targets.filter(item => item.reason === 'occluded');
  report = {version: 1, targets};
  console.log(`Alvos visíveis: ${targets.length - hidden.length}/${targets.length}` +
   (hidden.length ? ` (escondidos: ${hidden.map(item => item.shot + '/' + item.target).join(', ')})` : ''));
 } catch (error) {
  report = {version: 1, targets: [], error: String(error.message).slice(0, 300)};
  console.warn('Visibilidade dos alvos indisponível:', error.message);
 }
 const temporary = filename + '.' + process.pid + '.tmp';
 fs.writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n');
 fs.renameSync(temporary, filename);
}

function reviewSpokenCues(browser, config, episode) {
 const close = browser.close.bind(browser);
 browser.close = async function(...args) {
  try {
   const page = browser.contexts().flatMap(context => context.pages())[0];
   if (page && !page.isClosed()) {
    await measureTargets(page, config, episode);
    if (config.assembly && !config.proof_camera && !await page.evaluate(() => Boolean(window.AutoShortsSubjectVisibilityV1))) {
     await page.addScriptTag({path: path.join(__dirname, 'subject-visibility.js')});
    }
    const report = await page.evaluate(
     ({shots, fps, assembly, proof_camera}) => {
      const report = window.AutoShortsSpokenCues.review(shots, K.tl, fps);
      if (assembly) {
       report.assembly = [];
       for (const [index, shot] of shots.entries()) {
        if (!shot.action.startsWith('montagem_')) continue;
        const phrase = K.tl.frases[index], end = K.tl.frases[index + 1]?.inicio ?? K.tl.total;
        const event = window.AutoShortsSpokenCues.resolve(shot, phrase.palavras)[0];
        const target = CENA.objetosNarrativos?.[shot.target];
        const at = window.AUTOSHORTS_ASSEMBLY_CUES?.[shot.action] ?? event?.inicio;
        if (!Number.isFinite(at) || !target?.isObject3D) continue;
        const cue = Math.max(phrase.inicio, Math.min(at, end - .55));
        const samples = [.40, 1.13].map(offset => {
         K.quadro(Math.min(cue + offset, end - .001));
         return window.AutoShortsSubjectVisibilityV1.measure(THREE, K.renderer, K.scene, K.camera, target);
        });
        report.assembly.push({shot: shot.id, action: shot.action, target: shot.target, samples});
       }
      }
      if (proof_camera) {
       report.proof_camera = window.AUTOSHORTS_PROOF_CAMERA;
       const shot = shots[1], phrase = K.tl.frases[1], end = K.tl.frases[2].inicio;
       const event = window.AutoShortsSpokenCues.resolve(shot, phrase.palavras)[0];
       const at = window.AUTOSHORTS_ASSEMBLY_CUES?.[shot.action] ?? event?.inicio;
       const target = CENA.objetosNarrativos?.[shot.target];
       const contactId = window.AUTOSHORTS_ASSEMBLY_CONTACT?.[shot.action];
       const contact = CENA.objetosNarrativos?.[contactId];
       if (shot.action === 'resultado' && Number.isFinite(at) && target?.isObject3D) {
        const samples = [.4, 1.13].map(offset => {
         const time = Math.min(at + offset, end - .001);
         K.quadro(time);
         const visible = part => window.AutoShortsSubjectVisibilityV1.measure(THREE, K.renderer, K.scene, K.camera, part);
         return {time, ...visible(target), ...(contact && {contact: visible(contact)})};
        });
        report.opening_result = {shot: shot.id, target: shot.target, at, samples, contact: contactId};
       }
      }
      if (window.AUTOSHORTS_SURFACE_DEPTH) report.surface_depth = window.AUTOSHORTS_SURFACE_DEPTH;
      if (window.AUTOSHORTS_PHYSICAL_SOUND) report.physical_sounds = window.AUTOSHORTS_PHYSICAL_SOUND;
      return report;
     }, config
    );
    if (config.assembly) {
     report.assembly_hashes = Object.fromEntries(['cena.js', 'roteiro.json', 'testes/revisao.txt', 'testes/cenas.json']
      .map(name => [name, createHash('sha256').update(fs.readFileSync(path.join(episode, name))).digest('hex')]));
    }
    const filename = path.join(episode, 'testes', 'library-spoken-cues.json');
    const temporary = filename + '.' + process.pid + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n');
    fs.renameSync(temporary, filename);
    const aligned = report.cues.filter(cue => cue.status === 'in_frame').length;
    console.log(`Destaques na fala: ${aligned}/${report.cues.length} no enquadramento na palavra marcada.`);
   }
  } catch (error) {
   console.warn('Revisão dos destaques indisponível:', error.message);
  }
  return close(...args);
 };
}

function install(episode, python, repo) {
 const cover = process.argv.includes('--capa');
 const inspectCues = process.argv.includes('--revisar');
 const review = process.env.AUTOSHORTS_3D_REVIEW_PREVIEW === '1' &&
  (cover || inspectCues || process.argv.includes('--trecho'));
 if ((!cover && !review && !inspectCues) ||
     !fs.existsSync(path.join(episode, 'testes/library-build.json'))) return;
 const contract = JSON.parse(execFileSync(python, ['-m', 'autoshorts.library_cover', episode], {
  cwd: repo, encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024,
 }));
 if (!contract) return;
 let reviewScene;
 if (review) {
  const source = fs.readFileSync(path.join(episode, 'cena.js'), 'utf8');
  const editorialLimit = /tl\.total(?:<\d+|<=0)\|\|tl\.total>150/g;
  if (Array.from(source.matchAll(editorialLimit)).length !== 1) {
   throw Error('Limite de duração da cena nativa mudou');
  }
  // In the review renderer, keep the real elapsed time and validate editorial
  // duration in the Python delivery policy after the scene has loaded.
  reviewScene = source.replace(editorialLimit, 'tl.total<=0||tl.total>600');
 }
 const native = require(path.join(path.dirname(process.argv[1]), 'navegador.js'));
 const launch = native.abrir;
 native.abrir = async function(...args) {
  const result = await launch.apply(this, args);
  const cues = inspectCues && contract.spoken_cues;
  if (cues) reviewSpokenCues(result.browser, cues, episode);
  const newPage = result.browser.newPage.bind(result.browser);
  result.browser.newPage = async function(options) {
   const page = await newPage(options);
   preparePage(page, episode, cover ? contract : null, reviewScene);
   return page;
  };
  return result;
 };
}

module.exports = {install};
