// VR path test: the game's real WebXR code running against IWER (emulated Meta Quest 3
// with Touch controllers) in headless Chromium. No physical headset is involved.
import { launch, BASE_URL } from './launch.mjs';
import { buildSync } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const iwerBundle = buildSync({ entryPoints: [path.join(here, 'iwer-entry.js')], bundle: true, format: 'iife', write: false, logLevel: 'warning' }).outputFiles[0].text;
const t0 = Date.now(); const log = (s) => process.stdout.write(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}\n`);
const results = []; const check = (n, ok, d = '') => { results.push(!!ok); log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' :: ' + d : ''}`); };
const browser = await launch();
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; Document.prototype.exitPointerLock = function () {}; });   // headless has no real pointer lock: the tests set desktop.locked themselves
await page.evaluateOnNewDocument(iwerBundle);
await page.evaluateOnNewDocument(() => localStorage.setItem('the-last-era.settings.v1', JSON.stringify({ shadows: false, masterVolume: 0.8, sensitivity: 1, showLabels: true, quality: 'low' })));
page.on('pageerror', (e) => log('PAGEERROR ' + String(e.stack || e.message).slice(0, 500)));
page.on('error', (e) => log('PAGE CRASH ' + e.message));
let netErrors = 0;
page.on('console', (m) => { if (m.type() === 'error') { if (/Failed to load resource|ERR_/.test(m.text())) netErrors++; log('console.error ' + m.text().slice(0, 300)); } });
await page.goto(`${BASE_URL}/?debug&quality=low`, { waitUntil: 'domcontentloaded', timeout: 180000 });
for (let i = 0; i < 300; i++) { await new Promise((r) => setTimeout(r, 1000)); if (await page.evaluate(() => !document.getElementById('title-screen').classList.contains('hidden'))) break; }
const G = (fn, ...a) => page.evaluate(fn, ...a);
const frames = () => G(() => window.__LAST_ERA__.game.renderer.info.render.frame);
async function waitFrames(n, maxMs = 120000) {
  const f0 = await frames(); const s = Date.now();
  while ((await frames()) < f0 + n && Date.now() - s < maxMs) await new Promise((r) => setTimeout(r, 200));
  return (await frames()) - f0;
}
// quaternion that turns -Z toward a direction
function aimQuat(d) {
  const len = Math.hypot(d.x, d.y, d.z); const b = { x: d.x / len, y: d.y / len, z: d.z / len };
  const a = { x: 0, y: 0, z: -1 };
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  if (dot < -0.9999) return { x: 0, y: 1, z: 0, w: 0 };
  const c = { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
  const w = 1 + dot; const n = Math.hypot(c.x, c.y, c.z, w);
  return { x: c.x / n, y: c.y / n, z: c.z / n, w: w / n };
}
// Put a controller (in the dolly's local space, dolly yaw 0) and aim it at a world point.
async function aim(hand, local, worldTarget) {
  await G(({ hand, local, worldTarget, q }) => {
    const c = window.__XRDEV__.controllers[hand];
    c.position.set(local.x, local.y, local.z);
    c.quaternion.set(q.x, q.y, q.z, q.w);
  }, { hand, local, worldTarget, q: aimQuat(await G(({ local, worldTarget }) => {
    const d = window.__LAST_ERA__.game.player.dolly.position;
    return { x: worldTarget.x - d.x - local.x, y: worldTarget.y - d.y - local.y, z: worldTarget.z - d.z - local.z };
  }, { local, worldTarget })) });
  await waitFrames(2);
}
const press = async (hand, id, frames = 2) => { await G(({ hand, id }) => window.__XRDEV__.controllers[hand].updateButtonValue(id, 1), { hand, id }); await waitFrames(frames); await G(({ hand, id }) => window.__XRDEV__.controllers[hand].updateButtonValue(id, 0), { hand, id }); await waitFrames(2); };
const anchorPos = (id) => G((id) => {
  const g = window.__LAST_ERA__.game;
  const a = [...g.camp.anchors, ...g.landmarks.anchors].find((x) => x.userData.origInteract === id);
  a.updateWorldMatrix(true, false); const e = a.matrixWorld.elements; return { x: e[12], y: e[13], z: e[14] };
}, id);
const setDolly = (x, z) => G(({ x, z }) => { const d = window.__LAST_ERA__.game.player.dolly; d.position.set(x, 0, z); d.rotation.y = 0; }, { x, z });


// Aim a controller so the teleport arc lands on a ground point (solves the same
// projectile the game uses: speed 8.5 m/s, gravity 9.8, ground at y = 0).
async function aimAtGround(hand, local, ground) {
  const d = await G(() => ({ ...window.__LAST_ERA__.game.player.dolly.position }));
  const ox = d.x + local.x, oz = d.z + local.z, h = local.y;
  const hx = ground.x - ox, hz = ground.z - oz, D = Math.hypot(hx, hz);
  const land = (th) => { const vy = 8.5 * Math.sin(th), vh = 8.5 * Math.cos(th); const t = (vy + Math.sqrt(vy * vy + 2 * 9.8 * h)) / 9.8; return vh * t; };
  let lo = -1.45, hi = 0.6;   // more downward -> shorter
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (land(mid) < D) lo = mid; else hi = mid; }
  const th = (lo + hi) / 2;
  const dir = { x: (hx / D) * Math.cos(th), y: Math.sin(th), z: (hz / D) * Math.cos(th) };
  const q = aimQuat(dir);
  await G(({ hand, local, q }) => { const c = window.__XRDEV__.controllers[hand]; c.position.set(local.x, local.y, local.z); c.quaternion.set(q.x, q.y, q.z, q.w); }, { hand, local, q });
  await waitFrames(2);
}
async function menuItem(i) {
  const p = await G((i) => {
    const g = window.__LAST_ERA__.game; const m = g.vrMenu.mesh; m.updateMatrixWorld(true);
    const y = g.vrMenu.top + i * g.vrMenu.row + g.vrMenu.row / 2; const ly = (0.5 - y / g.vrMenu.height) * 1.0;
    const v = m.position.clone().set(0, ly, 0); m.localToWorld(v); return { x: v.x, y: v.y, z: v.z };
  }, i);
  await aim('right', { x: 0.15, y: 1.3, z: -0.2 }, p);
  await waitFrames(2);
  const hovered = await G(() => window.__LAST_ERA__.game.vrMenu.selected());
  await press('right', 'trigger', 2);
  return hovered;
}
const menu = () => G(() => ({ open: window.__LAST_ERA__.game.vrMenu.isOpen, title: window.__LAST_ERA__.game.vrMenu.title, mode: window.__LAST_ERA__.game.mode }));

// 1-2. support detection and session
const btn = await G(() => { const b = document.querySelector('#vr-button-slot button, #vr-button-slot a'); return b && b.textContent; });
check('1. WebXR support detected (ENTER VR offered)', /ENTER VR/i.test(btn || ''), btn);
await G(() => { window.__LAST_ERA__.game.renderer.xr.setFramebufferScaleFactor(0.1); document.querySelector('#vr-button-slot button').click(); });
for (let i = 0; i < 60 && !(await G(() => window.__LAST_ERA__.game.renderer.xr.isPresenting)); i++) await new Promise((r) => setTimeout(r, 500));
const st = await G(() => { const g = window.__LAST_ERA__.game; return { presenting: g.renderer.xr.isPresenting, mode: g.mode, xr: g.xr, refSpace: g.renderer.xr.getReferenceSpace() ? 'set' : 'none' }; });
check('2. immersive-vr session starts and enters play', st.presenting && st.xr && st.mode === 'playing', JSON.stringify(st));
const t1 = Date.now(); const n = await waitFrames(5);
check('   XR frames render through the session loop', n >= 5, `${n} frames in ${((Date.now() - t1) / 1000).toFixed(1)} s`);
await G(() => { window.__XRDEV__.stereoEnabled = true; }); await waitFrames(2);
const stereo = await G(() => window.__LAST_ERA__.game.renderer.xr.getCamera().cameras.length);
await G(() => { window.__XRDEV__.stereoEnabled = false; }); await waitFrames(2);
check('   stereoscopic rendering (two eye cameras)', stereo === 2, `cameras=${stereo}`);

// 3. head tracking (position and orientation), player height
await G(() => { window.__XRDEV__.position.set(0.6, 1.7, 0); window.__XRDEV__.quaternion.set(0, Math.sin(0.3), 0, Math.cos(0.3)); }); await waitFrames(3);
const head = await G(() => { const c = window.__LAST_ERA__.game.camera; return { x: +c.position.x.toFixed(2), y: +c.position.y.toFixed(2), qy: +c.quaternion.y.toFixed(3) }; });
check('3. head tracking: position, height and orientation follow the headset', Math.abs(head.x - 0.6) < 0.02 && Math.abs(head.y - 1.7) < 0.02 && Math.abs(head.qy - Math.sin(0.3)) < 0.01, JSON.stringify(head));
await G(() => { window.__XRDEV__.position.set(0, 1.6, 0); window.__XRDEV__.quaternion.set(0, 0, 0, 1); }); await waitFrames(2);

// 4-6. controllers and profiles
await G(() => { window.__XRDEV__.controllers.left.position.set(-0.3, 1.1, -0.3); window.__XRDEV__.controllers.right.position.set(0.3, 1.1, -0.3); }); await waitFrames(3);
const ctl = await G(() => { const g = window.__LAST_ERA__.game; return g.vr.controllers.map((c, i) => ({ hand: c.userData.handedness, x: +c.position.x.toFixed(2), profile: g.vr.grips[i].children[0]?.motionController?.id || null })); });
const L = ctl.find((c) => c.hand === 'left'), R = ctl.find((c) => c.hand === 'right');
check('4. left controller tracked', L && Math.abs(L.x + 0.3) < 0.02, JSON.stringify(L));
check('5. right controller tracked', R && Math.abs(R.x - 0.3) < 0.02, JSON.stringify(R));
for (let i = 0; i < 10 && !(await G(() => window.__LAST_ERA__.game.vr.grips.every((g) => g.children[0]?.motionController))); i++) await waitFrames(2);
const prof = await G(() => window.__LAST_ERA__.game.vr.grips.map((g) => g.children[0]?.motionController?.id || null));
check('6. controller profiles and models load from the bundled files (no downloads)', prof.every(Boolean) && netErrors === 0, JSON.stringify({ prof, netErrors }));

// 9-11, 13. teleport, valid landing, off-map, obstacle, snap turn
await setDolly(0, 2);
await aimAtGround('right', { x: 0.2, y: 1.2, z: -0.3 }, { x: 0.2, z: -3 });
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 1)); await waitFrames(3);
const arc = await G(() => { const v = window.__LAST_ERA__.game.vrLoco; return { arc: v.arcLine.visible, valid: !!v.lastValid, at: v.lastValid ? [+v.lastValid.x.toFixed(2), +v.lastValid.z.toFixed(2)] : null }; });
check('8. trigger input starts the teleport aim', arc.arc, JSON.stringify(arc));
check('10. valid destination detected where aimed', arc.valid && Math.hypot(arc.at[0] - 0.2, arc.at[1] + 3) < 0.4, JSON.stringify(arc));
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 0)); await waitFrames(6);
const tp = await G(() => { const d = window.__LAST_ERA__.game.player.dolly.position; const c = window.__LAST_ERA__.game.camera.getWorldPosition(d.clone()); return { x: +c.x.toFixed(2), z: +c.z.toFixed(2), y: +d.y.toFixed(2) }; });
check('9. teleport moves the player to the landing point, on the ground', Math.hypot(tp.x - 0.2, tp.z + 3) < 0.5 && tp.y === 0, JSON.stringify(tp));
await setDolly(63, 0);
await aimAtGround('right', { x: 0.2, y: 1.2, z: -0.3 }, { x: 69, z: -0.3 });
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 1)); await waitFrames(3);
const off = await G(() => { const v = window.__LAST_ERA__.game.vrLoco; return { valid: !!v.lastValid, red: v.reticle.material.color.getHex() === 0xb5543f }; });
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 0)); await waitFrames(4);
const stayed = await G(() => Math.abs(window.__LAST_ERA__.game.player.dolly.position.x - 63) < 0.01);
check('11. off-map destination rejected (red reticle, no move)', !off.valid && off.red && stayed, JSON.stringify({ ...off, stayed }));
const tree = await G(() => window.__LAST_ERA__.game.environment.occluders.find((o) => o.r < 0.5));
await setDolly(tree.x, tree.z + 4.5);
await aimAtGround('right', { x: 0, y: 1.2, z: -0.3 }, { x: tree.x, z: tree.z });
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 1)); await waitFrames(3);
const obs = await G(() => { const v = window.__LAST_ERA__.game.vrLoco; const r = v.reticle.getWorldPosition(v.reticle.position.clone()); return { valid: !!v.lastValid, red: v.reticle.material.color.getHex() === 0xb5543f, reticleToTrunk: +Math.hypot(r.x - 0, 0).toFixed(2) }; });
await G(() => window.__XRDEV__.controllers.right.updateButtonValue('trigger', 0)); await waitFrames(4);
const notMoved = await G((t) => Math.abs(window.__LAST_ERA__.game.player.dolly.position.z - (t.z + 4.5)) < 0.01, tree);
check('12. landing on a tree trunk rejected (no teleporting inside obstacles)', !obs.valid && obs.red && notMoved, JSON.stringify({ valid: obs.valid, red: obs.red, notMoved }));
const r0 = await G(() => window.__LAST_ERA__.game.player.dolly.rotation.y);
await G(() => window.__XRDEV__.controllers.right.updateAxes('thumbstick', 1, 0)); await waitFrames(3);
await G(() => window.__XRDEV__.controllers.right.updateAxes('thumbstick', 0, 0)); await waitFrames(2);
const r1 = await G(() => window.__LAST_ERA__.game.player.dolly.rotation.y);
check('13. snap turn 35° on the right thumbstick', Math.abs(Math.abs(r1 - r0) - (35 * Math.PI) / 180) < 1e-3, `${((r1 - r0) * 180 / Math.PI).toFixed(1)}°`);
await G(() => { window.__LAST_ERA__.game.player.dolly.rotation.y = 0; });

// 14, 24. object interaction and mission progression (mission 1 with grips)
async function grip(id, hand = 'right') {
  const a = await anchorPos(id);
  await setDolly(a.x, a.z + 0.9);
  await aim(hand, { x: 0, y: 1.0, z: -0.2 }, a);
  await press(hand, 'squeeze', 3);
}
for (const [id, hand] of [['read-log', 'right'], ['take-scanner', 'right'], ['take-revolver', 'left'], ['take-flashlight', 'right'], ['radio', 'right']]) await grip(id, hand);
const m1 = await G(() => { const s = window.__LAST_ERA__.game.state; return { notes: s.flags.notesRead, scanner: s.hasScanner, revolver: s.hasRevolver, flashlight: s.hasFlashlight, radio: s.flags.radioChecked, mission: s.missionIndex }; });
check('7/14. grip button: log, scanner, revolver, flashlight, radio', m1.notes && m1.scanner && m1.revolver && m1.flashlight && m1.radio, JSON.stringify(m1));
check('24. mission 1 completes in VR', m1.mission === 1, `mission ${m1.mission}`);
await grip('take-battery-camp');
check('21. battery collected with the grip', await G(() => window.__LAST_ERA__.game.state.batteries === 1));

// 20. flashlight: left stick forward, light follows the left hand
await G(() => window.__XRDEV__.controllers.left.updateAxes('thumbstick', 0, -1)); await waitFrames(3);
await G(() => window.__XRDEV__.controllers.left.updateAxes('thumbstick', 0, 0)); await waitFrames(2);
const fl = await G(() => { const g = window.__LAST_ERA__.game; return { on: g.flashlight.on, intensity: g.flashlight.light.intensity, onLeftHand: g.flashlight.holder.parent === g.vr.controllerFor('left') }; });
check('20. left stick forward switches the flashlight on, held in the left hand', fl.on && fl.intensity > 0 && fl.onLeftHand, JSON.stringify(fl));

// 15-17. scanning a clue and a creature, identification in front of the player
const clue = await G(() => { const a = window.__LAST_ERA__.game.trails['trex-trail'].anchor; a.updateWorldMatrix(true, false); const e = a.matrixWorld.elements; return { x: e[12], y: e[13], z: e[14] }; });
await setDolly(clue.x + 1.5, clue.z + 3);
await aim('left', { x: -0.2, y: 1.1, z: -0.2 }, clue);
await G(() => window.__XRDEV__.controllers.left.updateButtonValue('trigger', 1));
for (let i = 0; i < 120 && !(await G(() => window.__LAST_ERA__.game.state.clues['trex-trail'])); i++) await waitFrames(2);
const echo = await G(() => ({ clue: !!window.__LAST_ERA__.game.state.clues['trex-trail'], echoes: window.__LAST_ERA__.game.echoes.active.length }));
await G(() => window.__XRDEV__.controllers.left.updateButtonValue('trigger', 0)); await waitFrames(2);
check('15. mission clue scanned with the left trigger: Echo reconstruction plays', echo.clue && echo.echoes > 0, JSON.stringify(echo));
const mam = await G(() => { const m = window.__LAST_ERA__.game.creatures.byId('mammoth')[0]; return { x: m.root.position.x, y: m.root.position.y + m.size.y * 0.5, z: m.root.position.z }; });
await setDolly(mam.x, mam.z + 8);
await aim('left', { x: -0.2, y: 1.2, z: -0.2 }, mam);
await G(() => window.__XRDEV__.controllers.left.updateButtonValue('trigger', 1));
let idp = null;
for (let i = 0; i < 40; i++) {
  await waitFrames(2);
  const r = await G(() => { const g = window.__LAST_ERA__.game; const p = g.identification.panel; const eye = g.camera.getWorldPosition(p.plane.position.clone()); return { visible: p.visible && p.group.visible, dist: +p.plane.position.distanceTo(eye).toFixed(2), research: g.state.research.mammoth || 'undetected' }; });
  if (r.visible && !idp) idp = r;
  if (r.research === 'partial' || r.research === 'full') { idp = idp || r; idp.research = r.research; break; }
}
await G(() => window.__XRDEV__.controllers.left.updateButtonValue('trigger', 0)); await waitFrames(2);
check('17. identification panel appears in front of the player (≈1.6 m), not far away', idp && idp.visible && idp.dist > 0.8 && idp.dist < 1.8, JSON.stringify(idp));
check('16. creature scanned and classified in VR', idp && (idp.research === 'partial' || idp.research === 'full'), JSON.stringify(idp));

// 18-19. revolver in the right hand: fire and reload
await G(() => { const s = window.__LAST_ERA__.game.state; s.cylinder = 5; s.reserve = 6; window.__LAST_ERA__.game.combat.cooldown = 0; });
const gunHeld = await G(() => { const g = window.__LAST_ERA__.game; return { visible: g.combat.vrGun.visible, inRightHand: g.combat.vrGun.parent === g.vr.grips[g.vr.controllers.indexOf(g.vr.controllerFor('right'))] }; });
await aim('right', { x: 0.2, y: 1.2, z: -0.2 }, mam);
await press('right', 'a-button', 2);
const fired = await G(() => window.__LAST_ERA__.game.state.cylinder);
check('18. revolver held in the right hand; right A fires', gunHeld.visible && gunHeld.inRightHand && fired === 4, JSON.stringify({ ...gunHeld, cylinder: fired }));
await press('right', 'b-button', 2);
for (let i = 0; i < 30 && (await G(() => window.__LAST_ERA__.game.combat.reloading)); i++) await waitFrames(2);
const reloaded = await G(() => window.__LAST_ERA__.game.state.cylinder);
check('19. right B reloads', reloaded === 6, `cylinder ${reloaded}`);

// 22. pause menu: point and trigger; research page; resume
await press('right', 'thumbstick', 2);
const p1 = await menu();
const h1 = await menuItem(1);   // Research database
const p2 = await menu();
const h2 = await menuItem(0);   // Back
const h3 = await menuItem(0);   // Resume
const p3 = await menu();
check('22. pause opens a world-space menu; research page; resume by pointing + trigger', p1.open && p1.title === 'Paused' && h1 === 'research' && p2.title === 'Research database' && h2 === 'back' && h3 === 'resume' && !p3.open && p3.mode === 'playing', JSON.stringify({ p1, h1, p2, h2, h3, p3 }));

// 23. death and retry from the VR menu
await G(() => window.__LAST_ERA__.game.survival.damage(500, 'trex')); await waitFrames(2);
const d1 = await menu();
const hr = await menuItem(0);   // Retry from camp
const d2 = await G(() => ({ mode: window.__LAST_ERA__.game.mode, health: window.__LAST_ERA__.game.state.health, menu: window.__LAST_ERA__.game.vrMenu.isOpen }));
check('23. death shows the VR menu; Retry returns to camp alive', d1.open && d1.mode === 'over' && hr === 'retry' && d2.mode === 'playing' && d2.health === 100 && !d2.menu, JSON.stringify({ d1, hr, d2 }));

// 25. extraction and ending (rescue timer shortened in the test: 150 s at ~1 XR frame/s is impractical)
await G(() => { const s = window.__LAST_ERA__.game.state; for (const c of ['station', 'cache', 'ravine']) s.addComponent(c); });
await grip('radio');
await grip('radio');
const ex = await G(() => window.__LAST_ERA__.game.extraction.state);
await setDolly(-36, 32);
await waitFrames(3);
await G(() => { window.__LAST_ERA__.game.extraction.timer = 0.3; window.__LAST_ERA__.game.state.health = 100; });
for (let i = 0; i < 30 && (await G(() => window.__LAST_ERA__.game.mode)) !== 'ended'; i++) await waitFrames(2);
const e1 = await menu();
const hk = await menuItem(0);   // Keep exploring
const e2 = await G(() => ({ mode: window.__LAST_ERA__.game.mode, rescued: !!window.__LAST_ERA__.game.state.flags.rescued }));
check('25. radio repaired + transmitted by grip; holding the landing zone ends in rescue; Keep exploring', ex === 'active' && e1.open && e1.title === 'Rescue confirmed' && hk === 'keep-playing' && e2.mode === 'playing' && e2.rescued, JSON.stringify({ ex, e1, hk, e2 }));

// performance snapshot in XR
const perf = await G(() => { const r = window.__LAST_ERA__.game.renderer; return { calls: r.info.render.calls, tris: r.info.render.triangles, programs: r.info.programs.length, heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6) }; });
log('  XR render snapshot (software GL, per view): ' + JSON.stringify(perf));

// 26. save and exit VR from the menu
await press('right', 'thumbstick', 2);
const hx = await menuItem(5);   // Save and exit VR
await new Promise((r) => setTimeout(r, 3000));
const out = await G(() => { const g = window.__LAST_ERA__.game; return { presenting: g.renderer.xr.isPresenting, mode: g.mode, title: !document.getElementById('title-screen').classList.contains('hidden'), save: g.state.hasSave(), flashlightBack: g.flashlight.holder.parent === g.camera }; });
check('26. Save and exit VR returns safely to the title with progress saved', hx === 'exit-vr' && !out.presenting && out.mode === 'title' && out.title && out.save && out.flashlightBack, JSON.stringify({ hx, ...out }));

log(`SUMMARY ${results.filter(Boolean).length}/${results.length} checks passed`);
await browser.close();
