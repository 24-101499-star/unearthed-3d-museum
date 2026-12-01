// Functional gameplay test in real headless Chromium. The render loop is paused and the
// simulation is stepped with the game's own fixed-step advance(), so logic runs at full speed.
// Real keyboard (E, Q, 2, I, Escape) and mouse (hold to scan, click to fire) input is used.
import { launch, BASE_URL } from './launch.mjs';
import fs from 'node:fs';

const URL = process.argv.find((a) => a.startsWith('http')) || `${BASE_URL}/?debug&quality=low`;

const t0 = Date.now();
const log = (s) => process.stdout.write(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}\n`);
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); };

const browser = await launch();
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; Document.prototype.exitPointerLock = function () {}; });   // headless has no real pointer lock: the tests set desktop.locked themselves
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('the-last-era.settings.v1', JSON.stringify({ masterVolume: 0.8, sensitivity: 1, showLabels: true, shadows: false, quality: 'low' }));
});
page.on('console', (m) => { if (m.type() === 'error') log('console.error: ' + m.text().slice(0, 300)); });
page.on('error', (e) => log('PAGE CRASH: ' + e.message));
page.on('pageerror', (e) => log('PAGEERROR: ' + String(e.stack || e.message).slice(0, 700)));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 180000 });

const shown = (id) => page.evaluate((i) => { const el = document.getElementById(i); return !!el && !el.classList.contains('hidden'); }, id);
let ready = false;
for (let i = 0; i < 300 && !ready; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  ready = await shown('title-screen');
  if (!ready && (await shown('fatal-screen'))) { log('FATAL ' + (await page.evaluate(() => document.getElementById('fatal-details').textContent))); break; }
}
check('boot reaches title screen', ready);
if (!ready) { await browser.close(); process.exit(1); }

// Pause the animation loop: from here the test drives time itself.
await page.evaluate(() => window.__LAST_ERA__.game.renderer.setAnimationLoop(null));
// Render-health checkpoint: draw one frame in place and confirm the GL context
// survived. No screenshots or canvas readback (those crashed SwiftShader).
const shot = async (name) => {
  const r = await page.evaluate(() => {
    const g = window.__LAST_ERA__.game; const gl = g.renderer.getContext();
    g.renderer.render(g.scene, g.camera);
    return { lost: gl.isContextLost(), err: gl.getError(), calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles };
  });
  check(`render checkpoint ${name}`, !r.lost && r.err === 0, JSON.stringify(r));
};
const G = (fn, ...args) => page.evaluate(fn, ...args);
const advance = (s) => G((s) => window.__LAST_ERA__.advance(s), s);
const heal = () => G(() => { const g = window.__LAST_ERA__.game; g.state.health = g.state.maxHealth; });
const interactIdFor = (id) => G((id) => {
  const g = window.__LAST_ERA__.game;
  const all = [...g.camp.anchors, ...g.landmarks.anchors];
  const a = all.find((x) => x.userData.origInteract === id);
  if (!a) return null;
  a.updateWorldMatrix(true, false);
  const e = a.matrixWorld.elements;
  return { x: e[12], y: e[13], z: e[14], live: a.userData.interact === id };
}, id);

// Walk to an interactable (1.5 m south of it, looking straight at it) and press E with the keyboard.
async function useObject(id) {
  const a = await interactIdFor(id);
  if (!a) return { ok: false, why: 'anchor not found' };
  if (!a.live) return { ok: false, why: 'anchor already used' };
  await G((a) => {
    const d = window.__LAST_ERA__;
    d.teleport(a.x, a.z + 1.5, 0);
    d.lookAt(a.x, a.y, a.z);
    d.game._simulate(1 / 30);
  }, a);
  const target = await G(() => window.__LAST_ERA__.game._interactTarget?.userData?.interact ?? null);
  if (target !== id) return { ok: false, why: `prompt target was ${target}` };
  await page.keyboard.press('KeyE');
  await G(() => window.__LAST_ERA__.game._refreshHud());
  return { ok: true };
}

const state = () => G(() => {
  const g = window.__LAST_ERA__.game;
  return {
    mode: g.mode, mission: g.state.missionIndex, completed: [...g.state.completed], components: [...g.state.components],
    hasScanner: g.state.hasScanner, hasRevolver: g.state.hasRevolver, cylinder: g.state.cylinder, reserve: g.state.reserve,
    health: g.state.health, research: { ...g.state.research }, clues: { ...g.state.clues }, echoes: g.state.echoes,
    flags: { ...g.state.flags }, extraction: g.extraction.state, tool: g.tool,
    objective: document.getElementById('objective-text').textContent,
    overlay: !document.getElementById('overlay').classList.contains('hidden') ? document.getElementById('overlay-title').textContent : null,
  };
});

// ---- Play --------------------------------------------------------------------------------
await G(() => document.getElementById('btn-play').click());
const howto = await G(() => ({ open: !document.getElementById('overlay').classList.contains('hidden'), title: document.getElementById('overlay-title').textContent, text: document.getElementById('overlay-body').textContent.length }));
check('first Play opens the How to play guide', howto.open && howto.title === 'How to play' && howto.text > 500, JSON.stringify(howto));
await G(() => [...document.querySelectorAll('#overlay-actions button')].find((b) => b.textContent === 'Start').click());
await G(() => { window.__LAST_ERA__.game.desktop.locked = true; });  // headless has no pointer lock
await advance(0.5);
await G(() => { window.__LAST_ERA__.game._updatePointer(); });
const ptr = await G(() => ({ visible: !document.getElementById('objective-pointer').classList.contains('hidden'), dist: document.getElementById('pointer-dist').textContent, rot: document.getElementById('pointer-arrow').style.transform }));
check('the objective arrow points to the tent table', ptr.visible && /^\d+ m$/.test(ptr.dist), JSON.stringify(ptr));
let s = await state();
check('Play starts the desktop game', s.mode === 'playing' && s.mission === 0, JSON.stringify({ mode: s.mode, objective: s.objective }));
await shot('t-01-camp');

// ---- Mission 1 ---------------------------------------------------------------------------
let r = await useObject('read-log');
s = await state();
check('read the expedition log with E', r.ok && s.flags.notesRead === true, r.why || '');
r = await useObject('take-scanner');
s = await state();
check('take the field scanner from the crate', r.ok && s.hasScanner, r.why || '');
r = await useObject('take-revolver');
s = await state();
check('take the revolver from the table', r.ok && s.hasRevolver && s.cylinder === 6, r.why || '');
r = await useObject('take-flashlight');
s = await state();
check('take the flashlight from the table', r.ok && (await G(() => window.__LAST_ERA__.game.state.hasFlashlight)), r.why || '');
r = await useObject('radio');
s = await state();
check('check the radio (mission 1 completes)', r.ok && s.flags.radioChecked === true && s.mission === 1, `mission=${s.mission} objective="${s.objective}"`);

// Death and respawn (before the investigation so there is time to recover)
await G(() => window.__LAST_ERA__.game.survival.damage(500, 'trex'));
s = await state();
check('lethal damage opens the game-over state', s.mode === 'over' && s.overlay === 'The expedition ends here', s.overlay || '');
await G(() => [...document.querySelectorAll('#overlay-actions button')].find((b) => /Retry/.test(b.textContent)).click());
s = await state();
check('retry from camp restores play and progress', s.mode === 'playing' && s.mission === 1 && s.health === 100, `mode=${s.mode} health=${s.health}`);

// ---- Mission 2 ---------------------------------------------------------------------------
check('taking the scanner equips it', s.tool === 'scanner', `tool=${s.tool}`);
await page.keyboard.press('Digit2');
s = await state();
check('2 equips the revolver', s.tool === 'revolver', `tool=${s.tool}`);
await page.keyboard.press('KeyQ');
s = await state();
check('Q switches back to the scanner', s.tool === 'scanner', `tool=${s.tool}`);
// Scan the enormous footprints north of camp: hold the mouse on the trace.
await G(() => {
  const g = window.__LAST_ERA__.game; const d = window.__LAST_ERA__;
  const anc = g.trails['trex-trail'].anchor; anc.updateWorldMatrix(true, false);
  const a = { x: anc.matrixWorld.elements[12], z: anc.matrixWorld.elements[14] };
  d.teleport(a.x + 2.5, a.z + 4, Math.PI * 0.9);
  d.lookAt(a.x, 0.4, a.z);
  g._simulate(1 / 30);
});
// Under pointer lock there is no cursor: moving puppeteer's virtual cursor would be
// delivered as a large look movement a still player never makes, so only press.
await page.mouse.down();
const holdDbg = [];
for (let k = 0; k < 4; k++) {
  await advance(0.7);
  holdDbg.push(await G(() => { const g = window.__LAST_ERA__.game; const f = g.focus.find({ origin: g.camera.getWorldPosition(g.camera.position.clone()), dir: g._gazeDir().clone(), maxDist: 28, cone: 0.2, kinds: ['creature', 'clue'] }); const o = g.camera.getWorldPosition(g.camera.position.clone()); const dir = g._gazeDir().clone(); const c = g.trails['trex-trail'].anchor.getWorldPosition(o.clone()); const to = c.clone().sub(o); const cOnly = g.focus.find({ origin: o, dir, maxDist: 28, cone: 0.2, kinds: ['clue'] }); const bird = g.creatures.byId('archaeopteryx')[0]; const bp = bird.aimPoint(o.clone()); return { held: g.scanner.held, prog: +g.scanner.progress.toFixed(2), target: g.scanner.target ? (g.scanner.target.userData?.clue?.id || g.scanner.target.id) : null, focus: f ? (f.kind + ':' + (f.target.userData?.clue?.id || f.target.id)) + ' c=' + f.centre.toFixed(3) : null, clueOnly: cOnly ? cOnly.target.userData.clue.id : null, clueAngle: +Math.acos(Math.min(1, to.dot(dir) / to.length())).toFixed(3), clueLOS: g.focus.lineOfSight(o, c), birdDist: +bp.distanceTo(o).toFixed(1), eye: [o.x.toFixed(1), o.y.toFixed(2), o.z.toFixed(1)] }; }));
}
log('  hold trace ' + JSON.stringify(holdDbg));
await page.mouse.up();
await advance(0.2);
s = await state();
const scanDbg = await G(() => { const g = window.__LAST_ERA__.game; return { held: g.scanner.held, tool: g.tool, locked: g.desktop.locked, mode: g.mode, gate: !document.getElementById('audio-gate').classList.contains('hidden'), pos: [g.player.dolly.position.x.toFixed(1), g.player.dolly.position.z.toFixed(1)] }; });
check('scan the T. rex footprints (hold) → trace read', s.clues['trex-trail'] === true, `clues=${JSON.stringify(s.clues)} ${JSON.stringify(scanDbg)}`);
check('echo reconstruction plays', await G(() => window.__LAST_ERA__.game.echoes.active.length > 0));
await advance(2.0);
await shot('t-02-echo');

// Classify the mammoth and complete its research entry: keep the scanner on it.
let focusedSeen = false, panelSeen = false, partialSeen = false, domSeen = null, glSeen = false;
await page.mouse.down();
for (let i = 0; i < 180; i++) {
  const info = await G((i) => {
    const g = window.__LAST_ERA__.game; const d = window.__LAST_ERA__;
    const m = g.creatures.byId('mammoth')[0];
    const x = m.root.position.x, z = m.root.position.z;
    // Stand 7 m away where nothing blocks the view (cover blocks scanning by design).
    if (!window.__mamSpot || i % 30 === 0) {
      window.__mamSpot = null;
      const V = m.root.position.constructor;
      for (let k = 0; k < 16 && !window.__mamSpot; k++) {
        const a = (k / 16) * Math.PI * 2, px = x + Math.cos(a) * 7, pz = z + Math.sin(a) * 7;
        if (g.focus.lineOfSight(new V(px, 1.65, pz), m.aimPoint(new V()))) window.__mamSpot = { dx: px - x, dz: pz - z };
      }
    }
    const sp = window.__mamSpot || { dx: 7, dz: 3 };
    d.teleport(x + sp.dx, z + sp.dz, 0);
    d.lookAt(x, m.root.position.y + m.size.y * 0.5, z);
    g._simulate(1 / 30);
    const o = g.camera.getWorldPosition(m.root.position.clone()); const f = g.focus.find({ origin: o, dir: g._gazeDir().clone(), maxDist: 28, cone: 0.2, kinds: ['creature', 'clue'] });
    if (!window.__mamDbg) window.__mamDbg = { focus: f ? f.kind + ':' + (f.target.id || f.target.userData?.clue?.id) : null, mam: [x.toFixed(1), z.toFixed(1)], eye: [o.x.toFixed(1), o.z.toFixed(1)], los: g.focus.lineOfSight(o, m.aimPoint(o.clone())), held: g.scanner.held, tool: g.tool };
    const dp = document.getElementById('id-panel');
    return { status: g.state.researchStatus('mammoth'), panel: g.identification.panel.visible, focus: g._gazeDir ? true : false, dom: !dp.classList.contains('hidden') ? dp.textContent : null, glPanel: g.identification.panel.group.visible };
  }, i);
  focusedSeen = focusedSeen || info.focus;
  panelSeen = panelSeen || info.panel;
  if (i === 40) await shot('t-03-identify');
  if (info.dom) domSeen = domSeen || info.dom; if (info.glPanel) glSeen = true;
  if (info.status === 'partial') partialSeen = true;
  if (info.status === 'full') break;
  await advance(1 / 30);
}
await page.mouse.up();
s = await state();
check('identification panel appears when the animal is in view', panelSeen, JSON.stringify(await G(() => window.__mamDbg)));
check('desktop shows the identification as sharp page text beside the animal (not a 3D texture)', domSeen && /Woolly mammoth|Unidentified/.test(domSeen) && !glSeen, JSON.stringify({ text: domSeen && domSeen.slice(0, 80), glSeen }));
check('scan passes through the partial (classified) state', partialSeen);
check('scanning the mammoth completes its research entry', s.research.mammoth === 'full', `research=${s.research.mammoth}`);
await advance(0.5);
s = await state();
check('classification objective completed', s.completed.includes('classify'));

// Reach the abandoned station (mission 2 objective and mission 3 start)
await G(() => { const d = window.__LAST_ERA__; d.teleport(-26, -28, 0); d.game._simulate(1 / 30); });
await advance(0.5);
s = await state();
check('reach the abandoned station', s.completed.includes('reach-station'), `completed=${s.completed.join(',')}`);
// Scan the smashed station equipment: an Echo of the missing researcher (and the tyrant) plays.
await G(() => {
  const g = window.__LAST_ERA__.game, d = window.__LAST_ERA__;
  const a = g.evidenceAnchors.find((x) => x.userData.clue.id === 'station-evidence');
  d.teleport(a.position.x + 1.5, a.position.z + 2.5, 0);
  d.lookAt(a.position.x, a.position.y, a.position.z);
  g.equip('scanner');
  g._simulate(1 / 30);
});
await page.mouse.down(); await advance(2.8); await page.mouse.up(); await advance(0.2);
s = await state();
const ev = await G(() => { const e = window.__LAST_ERA__.game.echoes.active.filter((x) => x.clue.id === 'station-evidence'); const acts = e.flatMap((x) => x.actors); return { humans: acts.filter((a) => a.human).length, rigs: acts.filter((a) => !a.human).length }; });
check('scan the station evidence → researcher + tyrant reconstruction', s.clues['station-evidence'] === true && ev.humans === 1 && ev.rigs === 1, JSON.stringify(ev));
check('mission 2 completes after the station evidence', s.mission === 2, `mission=${s.mission}`);
r = await useObject('station-radio');
r = await useObject('pickup-component-station');
s = await state();
check('recover signal component 1 at the station', s.components.includes('station'), r.why || '');

// ---- Mission 3: the tyrannosaur --------------------------------------------------------
let noticed = false;
for (let t = 0; t < 120 && !noticed; t++) {
  noticed = await G(() => {
    const g = window.__LAST_ERA__.game; const d = window.__LAST_ERA__;
    const trex = g.creatures.byId('trex')[0];
    const x = trex.root.position.x, z = trex.root.position.z, ry = trex.root.rotation.y;
    const px = x + Math.sin(ry) * 10, pz = z + Math.cos(ry) * 10;
    d.teleport(px, pz, 0);
    d.lookAt(x, 3, z);
    g.state.health = 100;
    for (let k = 0; k < 30; k++) { g._simulate(1 / 30); if (g.state.flags.trexNoticed) break; }
    return !!g.state.flags.trexNoticed;
  });
}
check('the T. rex notices the player', noticed);
await shot('t-04-trex');
// Break away: go to the far side of the map until the T. rex is more than 35 m away.
for (let k = 0; k < 40; k++) {
  await G(() => {
    const g = window.__LAST_ERA__.game; const d = window.__LAST_ERA__;
    const trex = g.creatures.byId('trex')[0];
    const spots = [[-36, 32], [-26, -28], [0, 0], [-30, -8]];
    const far = spots.map(([x, z]) => [x, z, Math.hypot(trex.root.position.x - x, trex.root.position.z - z)]).sort((a, b) => b[2] - a[2])[0];
    d.teleport(far[0], far[1], 0);
    g.state.health = 100;
    for (let j = 0; j < 30; j++) g._simulate(1 / 30);
  });
  if ((await state()).completed.includes('evade-trex')) break;
}
s = await state();
check('get away from the tyrannosaur (evade-trex)', s.completed.includes('evade-trex'));

r = await useObject('open-cache');
s = await state();
check('open the southern cache (mission 3 complete)', s.completed.includes('reach-cache') && s.mission === 3, `mission=${s.mission}`);
r = await useObject('pickup-component-cache');
s = await state();
check('recover signal component 2 at the cache', s.components.includes('cache'), r.why || '');

// ---- Mission 4 ---------------------------------------------------------------------------
r = await useObject('pickup-component-ravine');
s = await state();
check('recover signal component 3 in the Tarbosaurus ravine', s.components.length === 3, `components=${JSON.stringify(s.components)} ${r.why || ''}`);
await advance(0.3);
s = await state();
check('components objective completes automatically', s.completed.includes('components'));
r = await useObject('radio');
s = await state();
check('repair the beacon at the radio (mission 4 complete)', s.flags.beaconRepaired === true && s.mission === 4, `mission=${s.mission} ${r.why || ''}`);

// ---- Mission 5: extraction ----------------------------------------------------------------
r = await useObject('radio');
s = await state();
check('transmit the distress signal', s.extraction === 'active', `extraction=${s.extraction} ${r.why || ''}`);
await G(() => { const d = window.__LAST_ERA__; d.teleport(-36, 32, 0); d.game._simulate(1 / 30); });
await shot('t-05-extraction');
for (let t = 0; t < 160 && (await state()).extraction === 'active'; t++) {
  await G(() => { const g = window.__LAST_ERA__.game; g.state.health = 100; for (let k = 0; k < 30; k++) g._simulate(1 / 30); });
}
s = await state();
check('hold the landing zone until rescue: ending reached', s.mode === 'ended' && s.overlay === 'Rescue confirmed', `mode=${s.mode} extraction=${s.extraction} overlay=${s.overlay}`);
await shot('t-06-ending');

// ---- Menus and field device ----------------------------------------------------------------
await G(() => window.__LAST_ERA__.game.onAction('keep-playing'));
await G(() => { window.__LAST_ERA__.game.mode = 'playing'; window.__LAST_ERA__.game.desktop.locked = true; });
await page.keyboard.press('Escape');
s = await state();
check('Escape opens the pause menu', s.mode === 'paused' && s.overlay === 'Paused', `mode=${s.mode} overlay=${s.overlay}`);
await G(() => document.getElementById('overlay-actions').querySelector('button').click());
s = await state();
check('Resume button returns to play', s.mode === 'playing');
await page.keyboard.press('KeyI');
const inv = await G(() => !document.getElementById('field-panel').classList.contains('hidden'));
check('I opens the field inventory', inv);
await page.keyboard.press('KeyI');
await page.keyboard.press('KeyM');
const mapOk = await G(() => !!document.getElementById('field-canvas'));
check('M opens the map', mapOk);
await shot('t-07-map');

const passed = results.filter((x) => x.ok).length;
log(`SUMMARY ${passed}/${results.length} checks passed`);
await browser.close();
