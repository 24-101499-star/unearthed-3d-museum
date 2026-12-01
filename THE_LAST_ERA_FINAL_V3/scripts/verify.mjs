#!/usr/bin/env node
/**
 * npm run verify — static checks that need no browser and no GPU.
 *  1. Every file the game loads exists in public/.
 *  2. Every .glb parses, needs only Draco + WebP (both decoded locally), and its
 *     animation clips and embedded license metadata are reported.
 *  3. Draco decoder files are vendored (no CDN at runtime).
 *  4. Every relative import in src/ resolves to a real file.
 *  5. Every element id the code looks up exists in index.html.
 * Exit code 1 if anything fails. Runtime behaviour is covered by the browser tests
 * described in README.md, not by this script.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const src = path.join(root, 'src');
let failures = 0;
const ok = (msg) => console.log(`  ok    ${msg}`);
const bad = (msg) => { failures++; console.log(`  FAIL  ${msg}`); };
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

// 1. every '/models/…', '/textures/…', '/audio/…' string in src/ exists
console.log('\n1. Asset paths referenced by the code');
const sources = walk(src).filter((f) => f.endsWith('.js'));
const refs = new Set();
for (const f of sources) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/['"`]\.?(\/(?:models|textures|audio|draco)\/[^'"`]+)['"`]/g)) refs.add(m[1]);
}
for (const r of [...refs].sort()) {
  const p = path.join(pub, r);
  if (r.endsWith('/')) (fs.existsSync(p) && fs.statSync(p).isDirectory() ? ok : bad)(`${r} (folder)`);
  else (fs.existsSync(p) && fs.statSync(p).size > 0 ? ok : bad)(`${r}`);
}

// 2. GLB inspection
console.log('\n2. Models (.glb)');
const allowedExt = new Set(['KHR_draco_mesh_compression', 'EXT_texture_webp', 'KHR_materials_emissive_strength', 'KHR_texture_transform']);
for (const f of fs.readdirSync(path.join(pub, 'models')).filter((x) => x.endsWith('.glb')).sort()) {
  const buf = fs.readFileSync(path.join(pub, 'models', f));
  if (buf.toString('ascii', 0, 4) !== 'glTF') { bad(`${f}: not a GLB`); continue; }
  const len = buf.readUInt32LE(12);
  const j = JSON.parse(buf.toString('utf8', 20, 20 + len));
  const req = j.extensionsRequired || [];
  const unknown = req.filter((e) => !allowedExt.has(e));
  const clips = (j.animations || []).map((a) => a.name || '(unnamed)');
  const lic = j.asset?.extras?.license || 'no license metadata';
  const msg = `${f}: clips=[${clips.join(', ') || 'none'}] license=${lic.split(' (')[0]}`;
  (unknown.length ? bad : ok)(unknown.length ? `${msg} UNSUPPORTED ${unknown}` : msg);
}

// 3. Draco decoder vendored
console.log('\n3. Local decoders');
for (const d of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
  const p = path.join(pub, 'draco', d);
  (fs.existsSync(p) && fs.statSync(p).size > 1000 ? ok : bad)(`public/draco/${d}`);
}

// 4. relative imports resolve
console.log('\n4. Module imports');
let importCount = 0;
for (const f of sources) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    importCount++;
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) bad(`${path.relative(root, f)} imports missing ${m[1]}`);
  }
}
ok(`${importCount} relative imports across ${sources.length} modules`);

// 5. DOM ids used by the code exist in index.html
console.log('\n5. DOM element ids');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const used = new Set();
for (const f of sources) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:\$|getElementById)\(\s*'([a-z0-9-]+)'\s*\)/g)) used.add(m[1]);
const dynamic = new Set(['field-canvas', 'out-volume', 'out-sens']);   // created at runtime by the UI
for (const id of [...used].sort()) if (!ids.has(id) && !dynamic.has(id)) bad(`#${id} used in code but missing from index.html`);
ok(`${used.size} ids referenced, all present (or created at runtime)`);

// 6. launcher and docs present
console.log('\n6. Project files');
for (const f of ['run-desktop.bat', 'README.md', 'ASSET_REPORT.md', 'VR_SETUP.md', 'package.json', 'vite.config.js']) {
  (fs.existsSync(path.join(root, f)) ? ok : bad)(f);
}

console.log(failures ? `\nverify: ${failures} problem(s) found\n` : '\nverify: all checks passed\n');
process.exit(failures ? 1 : 0);
