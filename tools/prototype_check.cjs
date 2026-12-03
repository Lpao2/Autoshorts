// Automatic checks for a standalone 3D asset (machine, background, animal or person), run in Node, no browser.
//   node tools/prototype_check.cjs <arquivo.js> <Namespace> --tipo maquina|fundo|animal|pessoa
// Prints mesh/triangle/material counts against the budget of the type, whether atualizar(t) is deterministic
// (same t, same frame, whatever was called before), whether anything sinks below the floor, and, for a
// background, whether the stage (radius 3 at the origin, up to 4 high) is free. Exit code 1 when a check fails.
const path = require('node:path'), fs = require('node:fs');
const T = require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const [file, ns] = process.argv.slice(2);
const i = process.argv.indexOf('--tipo'), tipo = i > 0 ? process.argv[i + 1] : 'maquina';
if (!file || !ns) { console.error('uso: prototype_check.cjs <arquivo.js> <Namespace> --tipo maquina|fundo|animal|pessoa'); process.exit(2); }
const LIMITES = {
  maquina: { malhas: [25, 320], triangulos: 40000, materiais: 40 },
  fundo: { malhas: [150, 650], triangulos: 90000, materiais: 45 },
  animal: { malhas: [25, 90], triangulos: 12000, materiais: 20 },
  pessoa: { malhas: [50, 130], triangulos: 16000, materiais: 32 },
}[tipo];
if (!LIMITES) { console.error('tipo desconhecido: ' + tipo); process.exit(2); }

const src = fs.readFileSync(path.resolve(file), 'utf8');
const proibidos = ['Math.random', 'Date.now', 'new Date', 'performance.now', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'fetch(', 'import(', 'TextureLoader', 'GLTFLoader'];
const achados = proibidos.filter(p => src.includes(p));
globalThis.window = globalThis;
const mod = require(path.resolve(file));
const api = mod[ns] || (mod.criar ? mod : globalThis[ns]);
if (!api || typeof api.criar !== 'function') { console.error('namespace sem criar(): ' + ns); process.exit(1); }

const a = api.criar({ THREE: T }), b = api.criar({ THREE: T });
let malhas = 0, tris = 0; const mats = new Set();
a.g.traverse(x => { if (x.isMesh) { malhas++; [].concat(x.material).forEach(m => mats.add(m)); const g = x.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });

// Determinismo: A passa por vários tempos antes; B vai direto. O quadro em t = 3.7 tem de ser igual.
for (let t = 0; t <= 9; t += .37) a.atualizar(t);
a.atualizar(3.7); b.atualizar(3.7);
a.g.updateWorldMatrix(true, true); b.g.updateWorldMatrix(true, true);
const ma = [], mb = [];
a.g.traverse(x => { if (x.isMesh) ma.push([x.matrixWorld.elements, x.visible]); });
b.g.traverse(x => { if (x.isMesh) mb.push([x.matrixWorld.elements, x.visible]); });
let difere = 0;
ma.forEach(([e, v], k) => { const [f, w] = mb[k]; if (v !== w || e.some((n, j) => Math.abs(n - f[j]) > 1e-6)) difere++; });

// Chão: nada abaixo de y = -0.02 (só conta o que está visível).
let abaixo = 0;
const caixa = new T.Box3();
a.g.traverse(x => { if (x.isMesh && x.visible) { caixa.setFromObject(x); if (caixa.min.y < -0.02) abaixo++; } });

// Palco livre (só fundo): nada além do chão (e de uma base de até 0,12 de altura) dentro do cilindro r = 3, até y = 4.
let noPalco = [];
if (tipo === 'fundo') {
  a.g.traverse(x => {
    if (!x.isMesh || !x.visible) return;
    caixa.setFromObject(x);
    if (caixa.max.y < .12 || caixa.min.y > 4) return;
    const cx = Math.max(caixa.min.x, Math.min(0, caixa.max.x)), cz = Math.max(caixa.min.z, Math.min(0, caixa.max.z));
    if (Math.hypot(cx, cz) < 3 && caixa.getSize(new T.Vector3()).length() < 60) noPalco.push(x.name || x.parent?.name || 'malha');
  });
}

const linhas = [], falhas = [];
const ok = (cond, txt) => { linhas.push((cond ? 'ok    ' : 'FALHA ') + txt); if (!cond) falhas.push(txt); };
ok(malhas >= LIMITES.malhas[0] && malhas <= LIMITES.malhas[1], `malhas ${malhas} (faixa ${LIMITES.malhas.join('–')})`);
ok(tris <= LIMITES.triangulos, `triângulos ${Math.round(tris)} (máx. ${LIMITES.triangulos})`);
ok(mats.size <= LIMITES.materiais, `materiais ${mats.size} (máx. ${LIMITES.materiais}; reaproveite com cache)`);
ok(difere === 0, `determinístico: ${difere} malhas diferentes entre os dois caminhos até t = 3.7`);
ok(abaixo === 0, `chão: ${abaixo} malhas abaixo de y = 0`);
ok(achados.length === 0, `código proibido: ${achados.join(', ') || 'nenhum'}`);
if (tipo === 'fundo') ok(noPalco.length === 0, `palco livre: ${noPalco.length ? noPalco.slice(0, 6).join(', ') : 'sim'}`);
if (typeof a.descartar === 'function') { a.descartar(); b.descartar(); } else ok(false, 'descartar() ausente');
console.log(`${ns} (${tipo})\n` + linhas.join('\n'));
process.exitCode = falhas.length ? 1 : 0;
